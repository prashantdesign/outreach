# Mailing Automation App Deployment Guide

This guide will help you deploy the "Mailing Automation" app, which consists of two parts:
1.  **Frontend (React):** A dashboard to search and view results. Hosted on **Firebase Hosting**.
2.  **Backend (Python):** An automation bot that logs into LinkedIn and sends emails. Hosted on **Google Cloud Run** or run **Locally**.

---

## Prerequisites

1.  **Google Cloud Account:** You need a Google Cloud project with billing enabled.
2.  **Firebase Project:** You already have one (`studio-9797335750-23776`).
3.  **Local Tools:**
    *   `node` and `npm` (for frontend)
    *   `python` (for backend)
    *   `gcloud` CLI (Google Cloud SDK)
    *   `firebase` CLI (`npm install -g firebase-tools`)

---

## Part 1: Deploy Frontend to Firebase Hosting

1.  **Login to Firebase:**
    ```bash
    firebase login
    ```

2.  **Initialize Firebase (if not done):**
    Run this in the root folder:
    ```bash
    firebase init hosting
    # Select your project: studio-9797335750-23776
    # Public directory: frontend/dist
    # Configure as a single-page app: Yes
    # Overwrite index.html: No
    ```

3.  **Build the Frontend:**
    ```bash
    cd frontend
    npm install
    npm run build
    cd ..
    ```

4.  **Deploy:**
    ```bash
    firebase deploy --only hosting
    ```
    You will get a URL (e.g., `https://studio-9797335750-23776.web.app`). This is your live dashboard!

---

## Part 2: Deploy Backend to Google Cloud Run

**WARNING:** LinkedIn actively blocks IP addresses from cloud providers like Google Cloud. Running this in the cloud *might* result in immediate blocks or captchas.
**Recommended:** Run the backend locally on your computer for safer automation.

### Option A: Run Locally (Recommended)

1.  **Install Python Dependencies:**
    ```bash
    cd backend
    pip install -r requirements.txt
    playwright install
    ```

2.  **Set Credentials:**
    *   You need a `serviceAccountKey.json` from Firebase Console -> Project Settings -> Service Accounts -> Generate New Private Key.
    *   Save it as `backend/serviceAccountKey.json`.
    *   Set the environment variable:
        ```bash
        export GOOGLE_APPLICATION_CREDENTIALS="serviceAccountKey.json"
        ```

3.  **Run the Bot:**
    ```bash
    python main.py
    ```
    Keep this terminal window open. It will listen for jobs you create on the frontend.

### Option B: Run on Google Cloud Run (Advanced)

1.  **Enable APIs:**
    Go to Google Cloud Console and enable:
    *   Cloud Build API
    *   Cloud Run API
    *   Artifact Registry API

2.  **Build Docker Image:**
    ```bash
    cd backend
    gcloud builds submit --tag gcr.io/studio-9797335750-23776/mailing-bot
    ```

3.  **Deploy to Cloud Run:**
    ```bash
    gcloud run deploy mailing-bot \
      --image gcr.io/studio-9797335750-23776/mailing-bot \
      --platform managed \
      --region us-central1 \
      --allow-unauthenticated \
      --memory 2Gi
    ```
    *Note: 2GB memory is minimum for running a browser (Playwright).*

---

## Part 3: Using the App

1.  Open the **Frontend URL**.
2.  Go to **Settings** and enter:
    *   Your Name, Position, Portfolio Link.
    *   LinkedIn Email & Password.
    *   Gmail Address & **App Password** (Not your regular password! Generate one in Google Account Security settings).
3.  Go to **Search**, enter a keyword (e.g., "Design Agencies in New York"), and click Start.
4.  The **Backend** (running locally or in cloud) will pick up the job, log in to LinkedIn, find companies, scrape emails, and (if auto-send is on) email them.
5.  View progress in the **Results** page.
