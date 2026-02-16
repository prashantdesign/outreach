import { useState } from 'react';
import { db } from '../firebase_config';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { useNavigate } from 'react-router-dom';

export default function Search() {
  const [keyword, setKeyword] = useState('');
  const [autoSend, setAutoSend] = useState(false);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!keyword.trim()) return;

    setLoading(true);
    try {
      const docRef = await addDoc(collection(db, "jobs"), {
        keyword: keyword,
        autoSend: autoSend,
        status: 'pending',
        createdAt: serverTimestamp(),
      });
      console.log("Document written with ID: ", docRef.id);
      // Redirect to results or show success
      navigate('/results');
    } catch (e) {
      console.error("Error adding document: ", e);
      alert("Error starting search.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto mt-20 bg-white p-8 rounded-lg shadow-md text-center">
      <h1 className="text-3xl font-bold mb-6 text-gray-800">Start Automation</h1>
      <p className="mb-6 text-gray-600">Enter a keyword to find startups and send emails.</p>

      <form onSubmit={handleSearch} className="space-y-4 text-left">
        <div>
          <label className="block text-sm font-medium text-gray-700">Search Keyword (e.g., "AI Startups")</label>
          <input
            type="text"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-3 border"
            placeholder="Graphic Design Agencies..."
            required
          />
        </div>

        <div className="flex items-center">
          <input
            id="auto-send"
            name="auto-send"
            type="checkbox"
            checked={autoSend}
            onChange={(e) => setAutoSend(e.target.checked)}
            className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
          />
          <label htmlFor="auto-send" className="ml-2 block text-sm text-gray-900">
            Automatically send emails (Skip manual review)
          </label>
        </div>

        <button
          type="submit"
          disabled={loading}
          className={`w-full flex justify-center py-3 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white ${loading ? 'bg-indigo-400' : 'bg-indigo-600 hover:bg-indigo-700'} focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500`}
        >
          {loading ? 'Starting...' : 'Start Search & Automation'}
        </button>
      </form>
    </div>
  );
}
