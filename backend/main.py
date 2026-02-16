import firebase_admin
from firebase_admin import credentials, firestore
import threading
import time
from playwright.sync_api import sync_playwright
import re
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
import os
import requests
from bs4 import BeautifulSoup
import urllib.parse

# Initialize Firebase
# NOTE: In production (Google Cloud), we use default credentials.
# For local dev, you might need a serviceAccountKey.json if not logged in via gcloud auth.
try:
    if not firebase_admin._apps:
        firebase_admin.initialize_app()
    db = firestore.client()
except Exception as e:
    print(f"Error initializing Firebase: {e}")
    db = None

def get_settings():
    """Fetches user settings from Firebase."""
    if not db: return None
    try:
        doc = db.collection("settings").document("user_config").get()
        if doc.exists:
            return doc.to_dict()
    except Exception as e:
        print(f"Error fetching settings: {e}")
    return None

def send_email(to_email, company_name, settings):
    """Sends an email using Gmail SMTP."""
    try:
        sender_email = settings.get("gmailUser")
        sender_password = settings.get("gmailAppPass")

        if not sender_email or not sender_password:
            print("Missing Gmail credentials.")
            return False

        msg = MIMEMultipart()
        msg['From'] = sender_email
        msg['To'] = to_email
        msg['Subject'] = f"Collaboration Inquiry for {company_name}"

        body = f"""
        Hi {company_name} Team,

        I hope this email finds you well.

        My name is {settings.get('name')}, and I am a {settings.get('position')}.
        I came across your company and was impressed by your work.

        I am looking for opportunities to collaborate. You can view my portfolio here:
        {settings.get('portfolioLink')}

        Looking forward to hearing from you.

        Best regards,
        {settings.get('name')}
        """
        msg.attach(MIMEText(body, 'plain'))

        server = smtplib.SMTP('smtp.gmail.com', 587)
        server.starttls()
        server.login(sender_email, sender_password)
        server.send_message(msg)
        server.quit()
        print(f"Email sent to {to_email}")
        return True
    except Exception as e:
        print(f"Error sending email to {to_email}: {e}")
        return False

def find_emails_on_website(url):
    """Scrapes a website for email addresses."""
    emails = set()
    try:
        # Simple scraping logic - in production, need to handle timeouts, headers, etc.
        headers = {'User-Agent': 'Mozilla/5.0'}
        if not url.startswith('http'):
            url = 'http://' + url

        response = requests.get(url, headers=headers, timeout=10)
        soup = BeautifulSoup(response.text, 'html.parser')

        # Regex for email
        new_emails = set(re.findall(r"[a-z0-9\.\-+_]+@[a-z0-9\.\-+_]+\.[a-z]+", soup.text, re.I))

        # Filter out common false positives (images, generic placeholder)
        for email in new_emails:
            if not email.endswith(('.png', '.jpg', '.jpeg', '.gif')) and len(email) > 5:
                emails.add(email)

        # Also check Contact page if found
        contact_link = soup.find('a', href=re.compile(r'contact', re.I))
        if contact_link:
            contact_url = urllib.parse.urljoin(url, contact_link['href'])
            resp_contact = requests.get(contact_url, headers=headers, timeout=10)
            soup_contact = BeautifulSoup(resp_contact.text, 'html.parser')
            contact_emails = set(re.findall(r"[a-z0-9\.\-+_]+@[a-z0-9\.\-+_]+\.[a-z]+", soup_contact.text, re.I))
            for email in contact_emails:
                 if not email.endswith(('.png', '.jpg', '.jpeg', '.gif')) and len(email) > 5:
                    emails.add(email)

    except Exception as e:
        print(f"Error scraping {url}: {e}")

    return list(emails)

def process_search_job(job_id, job_data):
    """Main automation logic."""
    print(f"Processing job {job_id} for keyword: {job_data.get('keyword')}")

    settings = get_settings()
    if not settings:
        print("No settings found. Aborting.")
        return

    keyword = job_data.get('keyword')
    auto_send = job_data.get('autoSend', False)

    try:
        with sync_playwright() as p:
            # Launch browser (headless=True for server, False for debug)
            browser = p.chromium.launch(headless=True)
            page = browser.new_page()

            # 1. Login to LinkedIn
            print("Logging into LinkedIn...")
            page.goto("https://www.linkedin.com/login")
            page.fill("#username", settings.get('linkedinUser'))
            page.fill("#password", settings.get('linkedinPass'))
            page.click("button[type='submit']")
            page.wait_for_timeout(3000) # Wait for login

            if "checkpoint" in page.url or "challenge" in page.url:
                print("LinkedIn Security Checkpoint triggered. Cannot proceed automatically.")
                # Update job status to error
                db.collection("jobs").document(job_id).update({"status": "error", "error": "LinkedIn Verification Required"})
                browser.close()
                return

            # 2. Search for Companies
            print(f"Searching for {keyword}...")
            search_url = f"https://www.linkedin.com/search/results/companies/?keywords={urllib.parse.quote(keyword)}"
            page.goto(search_url)
            page.wait_for_timeout(3000)

            # Extract company links (Simplified selector, might need adjustment as LI changes often)
            company_elements = page.query_selector_all(".entity-result__title-text a")

            companies_found = []
            for el in company_elements[:5]: # Limit to 5 for demo/safety
                link = el.get_attribute("href")
                name = el.inner_text().strip()
                companies_found.append({"name": name, "link": link})

            print(f"Found {len(companies_found)} companies.")

            # 3. Visit Company Pages to get Website
            for company in companies_found:
                try:
                    page.goto(company['link'] + "about/") # Go to About section directly
                    page.wait_for_timeout(2000)

                    # Extract website link
                    # This selector is tricky and changes.
                    # Generally look for specific section or class.
                    website_locator = page.locator("section.artdeco-card a[href^='http']:not([href*='linkedin'])").first
                    if website_locator.count() > 0:
                        website = website_locator.get_attribute("href")
                    else:
                        website = None

                    if website:
                        print(f"Website for {company['name']}: {website}")
                        # 4. Find Emails
                        emails = find_emails_on_website(website)
                        print(f"Emails found: {emails}")

                        if emails:
                            primary_email = emails[0] # Just take the first one

                            # Store Lead in Firestore
                            lead_ref = db.collection("leads").add({
                                "companyName": company['name'],
                                "website": website,
                                "email": primary_email,
                                "status": "found", # initial status
                                "jobId": job_id,
                                "createdAt": firestore.SERVER_TIMESTAMP
                            })
                            lead_id = lead_ref[1].id

                            if auto_send:
                                success = send_email(primary_email, company['name'], settings)
                                new_status = "sent" if success else "failed"
                                db.collection("leads").document(lead_id).update({"status": new_status})

                except Exception as e:
                    print(f"Error processing company {company['name']}: {e}")

            browser.close()

            # Mark job as complete
            db.collection("jobs").document(job_id).update({"status": "completed"})

    except Exception as e:
        print(f"Critical error in automation: {e}")
        db.collection("jobs").document(job_id).update({"status": "failed", "error": str(e)})

def listen_for_jobs():
    """Listens for new jobs in Firestore."""
    if not db: return

    callback_done = threading.Event()

    def on_snapshot(col_snapshot, changes, read_time):
        for change in changes:
            if change.type.name == 'ADDED':
                job_data = change.document.to_dict()
                if job_data.get('status') == 'pending':
                    print(f"New job detected: {change.document.id}")
                    # Run processing in a separate thread so we don't block the listener
                    threading.Thread(target=process_search_job, args=(change.document.id, job_data)).start()
                    # Mark as processing immediately to avoid double pick-up (if we had multiple workers)
                    db.collection("jobs").document(change.document.id).update({"status": "processing"})

    col_query = db.collection("jobs").where("status", "==", "pending")
    query_watch = col_query.on_snapshot(on_snapshot)

    # Keep the main thread alive
    try:
        while True:
            time.sleep(1)
    except KeyboardInterrupt:
        pass

if __name__ == "__main__":
    print("Backend Automation Service Started...")
    listen_for_jobs()
