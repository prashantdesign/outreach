import { Link } from 'react-router-dom';

export default function Navbar() {
  return (
    <nav className="bg-indigo-600 p-4 text-white shadow-md">
      <div className="container mx-auto flex justify-between items-center">
        <Link to="/" className="text-xl font-bold">Mailing Automation</Link>
        <div className="space-x-4">
          <Link to="/" className="hover:text-indigo-200">Search</Link>
          <Link to="/results" className="hover:text-indigo-200">Results</Link>
          <Link to="/settings" className="hover:text-indigo-200">Settings</Link>
        </div>
      </div>
    </nav>
  );
}
