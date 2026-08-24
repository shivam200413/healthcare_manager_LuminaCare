import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { authAPI } from '../api/client.js';
import { useAuth } from '../App.jsx';

export default function Register() {
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'patient' });
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await authAPI.register(form);
      login(res.user, res.token);
      navigate('/patient');
    } catch (err) { 
      alert(err.error || 'Oops, we couldn\'t create your account.'); 
    } finally { setLoading(false); }
  };

  return (
    <div className="flex items-center justify-center min-h-[calc(100vh-5rem)] bg-slate-50 px-4">
      <div className="max-w-md w-full card my-10">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 mb-2">Create Account</h1>
          <p className="text-slate-500">Join LuminaCare to manage your health seamlessly.</p>
        </div>
        <form onSubmit={submit} className="space-y-5">
          <div>
            <label className="label">Full Name</label>
            <input type="text" value={form.name} onChange={e=>setForm({...form, name: e.target.value})} className="input" placeholder="Jane Doe" required />
          </div>
          <div>
            <label className="label">Email Address</label>
            <input type="email" value={form.email} onChange={e=>setForm({...form, email: e.target.value})} className="input" placeholder="you@example.com" required />
          </div>
          <div>
            <label className="label">Create Password</label>
            <input type="password" value={form.password} onChange={e=>setForm({...form, password: e.target.value})} className="input" placeholder="••••••••" minLength={6} required />
          </div>
          <button type="submit" disabled={loading} className="btn-primary w-full py-3 mt-2 shadow-blue-500/25">
            {loading ? 'Creating account...' : 'Create Account'}
          </button>
        </form>
        <p className="text-center text-sm text-slate-500 mt-6">
          Already have an account? <Link to="/login" className="font-semibold text-blue-600 hover:underline">Sign in here</Link>
        </p>
      </div>
    </div>
  );
}
