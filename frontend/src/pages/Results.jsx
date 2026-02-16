import { useEffect, useState } from 'react';
import { db } from '../firebase_config';
import { collection, query, orderBy, onSnapshot, doc, updateDoc, deleteDoc } from 'firebase/firestore';

export default function Results() {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ total: 0, sent: 0, pending: 0, failed: 0 });

  useEffect(() => {
    const q = query(collection(db, "leads"), orderBy("createdAt", "desc"));
    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const leadsData = [];
      let total = 0, sent = 0, pending = 0, failed = 0;

      querySnapshot.forEach((doc) => {
        const data = doc.data();
        leadsData.push({ id: doc.id, ...data });

        total++;
        if (data.status === 'sent') sent++;
        else if (data.status === 'found') pending++;
        else if (data.status === 'failed') failed++;
      });

      setLeads(leadsData);
      setStats({ total, sent, pending, failed });
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const handleSend = async (id) => {
    if(!window.confirm("Are you sure you want to send this email?")) return;
    try {
      await updateDoc(doc(db, "leads", id), { status: 'sending' });
    } catch (e) {
      console.error("Error updating lead: ", e);
    }
  };

  const handleDelete = async (id) => {
    if(!window.confirm("Delete this lead?")) return;
    try {
      await deleteDoc(doc(db, "leads", id));
    } catch (e) {
      console.error("Error deleting lead: ", e);
    }
  };

  return (
    <div className="max-w-7xl mx-auto mt-8 px-4 sm:px-6 lg:px-8">
      {/* Header & Stats */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Campaign Dashboard</h1>
        <p className="mt-2 text-sm text-gray-600">Overview of your outreach performance.</p>

        <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-4">
          <div className="bg-white overflow-hidden shadow rounded-lg">
            <div className="px-4 py-5 sm:p-6">
              <dt className="text-sm font-medium text-gray-500 truncate">Total Leads Found</dt>
              <dd className="mt-1 text-3xl font-semibold text-gray-900">{stats.total}</dd>
            </div>
          </div>
          <div className="bg-white overflow-hidden shadow rounded-lg">
            <div className="px-4 py-5 sm:p-6">
              <dt className="text-sm font-medium text-gray-500 truncate">Emails Sent</dt>
              <dd className="mt-1 text-3xl font-semibold text-green-600">{stats.sent}</dd>
            </div>
          </div>
          <div className="bg-white overflow-hidden shadow rounded-lg">
            <div className="px-4 py-5 sm:p-6">
              <dt className="text-sm font-medium text-gray-500 truncate">Pending Review</dt>
              <dd className="mt-1 text-3xl font-semibold text-yellow-600">{stats.pending}</dd>
            </div>
          </div>
          <div className="bg-white overflow-hidden shadow rounded-lg">
            <div className="px-4 py-5 sm:p-6">
              <dt className="text-sm font-medium text-gray-500 truncate">Failed / Skipped</dt>
              <dd className="mt-1 text-3xl font-semibold text-red-600">{stats.failed}</dd>
            </div>
          </div>
        </div>
      </div>

      {/* Leads Table */}
      <div className="flex flex-col">
        <div className="-my-2 overflow-x-auto sm:-mx-6 lg:-mx-8">
          <div className="py-2 align-middle inline-block min-w-full sm:px-6 lg:px-8">
            <div className="shadow overflow-hidden border-b border-gray-200 sm:rounded-lg">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Company</th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Contact</th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Website</th>
                    <th scope="col" className="relative px-6 py-3">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {loading ? (
                    <tr><td colSpan="5" className="px-6 py-4 text-center">Loading data...</td></tr>
                  ) : leads.length === 0 ? (
                    <tr><td colSpan="5" className="px-6 py-4 text-center text-gray-500">No leads found. Start a search!</td></tr>
                  ) : leads.map((lead) => (
                    <tr key={lead.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900">{lead.companyName}</div>
                        <div className="text-xs text-gray-500">Job ID: {lead.jobId ? lead.jobId.slice(0,6) : 'N/A'}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">{lead.email || "No email found"}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full
                          ${lead.status === 'sent' ? 'bg-green-100 text-green-800' :
                            lead.status === 'failed' ? 'bg-red-100 text-red-800' :
                            lead.status === 'sending' ? 'bg-blue-100 text-blue-800' :
                            'bg-yellow-100 text-yellow-800'}`}>
                          {lead.status.charAt(0).toUpperCase() + lead.status.slice(1)}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {lead.website ? (
                          <a href={lead.website} target="_blank" rel="noopener noreferrer" className="text-indigo-600 hover:text-indigo-900">
                            Visit Site
                          </a>
                        ) : 'N/A'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        {lead.status === 'found' && lead.email && (
                          <button onClick={() => handleSend(lead.id)} className="text-indigo-600 hover:text-indigo-900 mr-4">
                            Send
                          </button>
                        )}
                        <button onClick={() => handleDelete(lead.id)} className="text-red-600 hover:text-red-900">
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
