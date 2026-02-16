import { useState, useEffect } from 'react';
import { db } from '../firebase_config';
import { doc, getDoc, setDoc } from 'firebase/firestore';

export default function Settings() {
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState({
    name: '',
    position: '',
    portfolioLink: '',
    linkedinUser: '',
    linkedinPass: '',
    gmailUser: '',
    gmailAppPass: '',
  });

  const settingsRef = doc(db, "settings", "user_config");

  useEffect(() => {
    async function fetchSettings() {
      const docSnap = await getDoc(settingsRef);
      if (docSnap.exists()) {
        setFormData(docSnap.data());
      }
      setLoading(false);
    }
    fetchSettings();
  }, []);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await setDoc(settingsRef, formData);
      alert('Settings saved successfully!');
    } catch (error) {
      console.error("Error saving settings: ", error);
      alert('Error saving settings.');
    }
  };

  if (loading) return <div className="text-center mt-10">Loading settings...</div>;

  return (
    <div className="max-w-2xl mx-auto mt-10 bg-white p-8 rounded-lg shadow-md">
      <h2 className="text-2xl font-bold mb-6 text-gray-800">Application Settings</h2>
      <form onSubmit={handleSubmit} className="space-y-4">

        {/* Personal Info */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Your Name</label>
            <input type="text" name="name" value={formData.name} onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2 border" required />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Position</label>
            <input type="text" name="position" value={formData.position} onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2 border" required />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700">Portfolio Link</label>
          <input type="url" name="portfolioLink" value={formData.portfolioLink} onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2 border" required />
        </div>

        {/* LinkedIn Credentials */}
        <div className="border-t pt-4 mt-4">
          <h3 className="text-lg font-semibold text-gray-700 mb-2">LinkedIn Automation</h3>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">LinkedIn Email</label>
              <input type="email" name="linkedinUser" value={formData.linkedinUser} onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2 border" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">LinkedIn Password</label>
              <input type="password" name="linkedinPass" value={formData.linkedinPass} onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2 border" required />
            </div>
          </div>
          <p className="text-xs text-red-500 mt-1">Warning: Using your personal LinkedIn account for automation carries a risk of restriction.</p>
        </div>

        {/* Gmail Credentials */}
        <div className="border-t pt-4 mt-4">
          <h3 className="text-lg font-semibold text-gray-700 mb-2">Email Sending (Gmail)</h3>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Gmail Address</label>
              <input type="email" name="gmailUser" value={formData.gmailUser} onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2 border" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">App Password</label>
              <input type="password" name="gmailAppPass" value={formData.gmailAppPass} onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2 border" required />
            </div>
          </div>
           <p className="text-xs text-gray-500 mt-1">Use an App Password generated from your Google Account security settings.</p>
        </div>

        <div className="pt-4">
          <button type="submit" className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500">
            Save Settings
          </button>
        </div>
      </form>
    </div>
  );
}
