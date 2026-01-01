
import React, { useState } from 'react';
import { UserRole } from '../types';
import { apiService } from '../api';

interface LoginProps {
  onLogin: (user: { name: string; role: UserRole }) => void;
}

const Login: React.FC<LoginProps> = ({ onLogin }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username) return alert('Please enter username');
    if (!password) return alert('Please enter password');
    
    setLoading(true);
    try {
      // Authenticate user via API
      const response = await apiService.login(username, password);
      onLogin({ name: response.name, role: response.role as UserRole });
    } catch (error: any) {
      alert(error.message || 'Invalid username or password!');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-indigo-900 p-4">
      <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-md">
        <div className="text-center mb-8">
          <div className="bg-indigo-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
            <i className="fa-solid fa-utensils text-2xl text-indigo-600"></i>
          </div>
          <h1 className="text-2xl font-bold text-gray-800">BharatPOS</h1>
          <p className="text-gray-500">Sign in to your restaurant console</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Username</label>
            <input 
              type="text" 
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition uppercase"
              placeholder="Enter username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              autoFocus
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
            <input 
              type="password" 
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition"
              placeholder="Enter password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button 
            type="submit"
            disabled={loading}
            className="w-full bg-indigo-600 text-white py-3 rounded-lg font-bold hover:bg-indigo-700 shadow-lg transition-all active:scale-95 disabled:opacity-50"
          >
            {loading ? 'Logging in...' : 'Access System'}
          </button>
        </form>

        <div className="mt-8 text-center">
          <p className="text-xs text-gray-400 mb-2">Default Login:</p>
          <p className="text-xs text-gray-600 font-mono">admin / nssoft</p>
        </div>
      </div>
    </div>
  );
};

export default Login;
