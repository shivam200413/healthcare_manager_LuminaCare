import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { HeartPulse, LogOut, User, CalendarDays, Shield } from 'lucide-react';
import { useAuth } from '../App.jsx';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => { logout(); navigate('/login'); };

  const roleLinks = {
    patient: [{ to: '/patient', label: 'My Care Plan', icon: CalendarDays }, { to: '/book', label: 'Find a Doctor', icon: HeartPulse }],
    doctor: [{ to: '/doctor', label: 'Today\'s Patients', icon: HeartPulse }],
    admin: [{ to: '/admin', label: 'Clinic Dashboard', icon: Shield }],
  };
  const links = user ? (roleLinks[user.role] || []) : [];

  return (
    <nav className="bg-white/80 backdrop-blur-md border-b border-slate-100 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          <Link to="/" className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center shadow-sm shadow-blue-500/20">
              <HeartPulse className="w-6 h-6 text-white" />
            </div>
            <span className="font-bold text-slate-800 text-xl tracking-tight hidden sm:block">LuminaCare</span>
          </Link>
          
          <div className="flex items-center gap-2">
            {links.map(({ to, label, icon: Icon }) => (
              <Link key={to} to={to} className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-colors">
                <Icon className="w-4 h-4" /> <span className="hidden sm:block">{label}</span>
              </Link>
            ))}
          </div>

          <div className="flex items-center gap-4">
            {user ? (
              <>
                <div className="hidden sm:flex items-center gap-3 text-sm text-slate-600 border-r border-slate-200 pr-4">
                  <div className="w-9 h-9 rounded-full bg-blue-50 flex items-center justify-center text-blue-600 font-bold border border-blue-100">
                    {user.name.charAt(0)}
                  </div>
                  <div>
                    <p className="font-semibold text-slate-800 leading-none">{user.name}</p>
                    <p className="text-xs text-slate-500 mt-1 capitalize font-medium">{user.role}</p>
                  </div>
                </div>
                <button onClick={handleLogout} className="btn-secondary text-sm py-2 px-3">
                  <LogOut className="w-4 h-4" /> <span className="hidden sm:block">Sign Out</span>
                </button>
              </>
            ) : (
              <div className="flex gap-3">
                <Link to="/login" className="btn-secondary text-sm">Sign In</Link>
                <Link to="/register" className="btn-primary text-sm shadow-blue-500/20">Join LuminaCare</Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
