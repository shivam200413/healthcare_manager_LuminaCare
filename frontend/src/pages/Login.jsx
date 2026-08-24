import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { authAPI } from '../api/client.js';
import { useAuth } from '../App.jsx';

export default function Login() {
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await authAPI.login(form);
      login(res.user, res.token);
      navigate(res.user.role === 'doctor' ? '/doctor' : res.user.role === 'admin' ? '/admin' : '/patient');
    } catch (err) { 
      alert(err.error || 'Oops, we couldn\'t sign you in. Please check your details.'); 
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-[calc(100vh-5rem)] bg-slate-50 px-4">
      <div className="max-w-md w-full card mt-[-10vh]">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 mb-2">Welcome Back 👋</h1>
          <p className="text-slate-500">Sign in to continue managing your care journey.</p>
        </div>
        <form onSubmit={submit} className="space-y-5">
          <div>
            <label className="label">Email Address</label>
            <input type="email" value={form.email} onChange={e=>setForm({...form, email: e.target.value})} className="input" placeholder="you@example.com" required />
          </div>
          <div>
            <label className="label">Password</label>
            <input type="password" value={form.password} onChange={e=>setForm({...form, password: e.target.value})} className="input" placeholder="••••••••" required />
          </div>
          <button type="submit" disabled={loading} className="btn-primary w-full py-3 mt-2 shadow-blue-500/25">
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>
        <p className="text-center text-sm text-slate-500 mt-6">
          Don't have an account? <Link to="/register" className="font-semibold text-blue-600 hover:underline">Join us today</Link>
        </p>
      </div>
    </div>
  );
}
