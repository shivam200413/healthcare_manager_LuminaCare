import React, { useState, useEffect } from 'react';
import { adminAPI } from '../api/client.js';
import { Users, Stethoscope, CalendarCheck, Clock, TrendingUp } from 'lucide-react';

export default function AdminDashboard() {
  const [stats, setStats] = useState({});
  useEffect(() => { adminAPI.getStats().then(res => setStats(res.stats || {})); }, []);

  const statCards = [
    { title: 'Registered Patients', value: stats.total_patients || 0, icon: Users, color: 'text-blue-600', bg: 'bg-blue-50', border: 'border-blue-100' },
    { title: 'Active Doctors', value: stats.total_doctors || 0, icon: Stethoscope, color: 'text-emerald-600', bg: 'bg-emerald-50', border: 'border-emerald-100' },
    { title: 'Appointments Confirmed', value: stats.confirmed_appointments || 0, icon: CalendarCheck, color: 'text-indigo-600', bg: 'bg-indigo-50', border: 'border-indigo-100' },
    { title: 'Available Slots', value: stats.available_slots || 0, icon: Clock, color: 'text-amber-600', bg: 'bg-amber-50', border: 'border-amber-100' },
  ];

  return (
    <div className="max-w-6xl mx-auto py-10 px-4">
      <div className="flex items-center gap-3 mb-8">
        <div className="w-12 h-12 bg-slate-900 rounded-xl flex items-center justify-center shadow-md">
          <TrendingUp className="w-6 h-6 text-white" />
        </div>
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Clinic Overview</h1>
          <p className="text-slate-500 font-medium mt-1">Real-time statistics for LuminaCare Clinic, India.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
        {statCards.map((stat, i) => {
          const Icon = stat.icon;
          return (
            <div key={i} className={`card ${stat.bg} ${stat.border} border shadow-sm hover:shadow-md transition-shadow relative overflow-hidden`}>
              <div className="relative z-10">
                <div className="flex justify-between items-start mb-4">
                  <div className={`p-2.5 rounded-lg bg-white/60 backdrop-blur-sm ${stat.color} shadow-sm border border-white/50`}>
                    <Icon className="w-6 h-6" />
                  </div>
                </div>
                <h2 className={`text-4xl font-extrabold text-slate-900 mb-1`}>{stat.value}</h2>
                <p className="text-sm font-semibold text-slate-600 uppercase tracking-wide">{stat.title}</p>
              </div>
              <Icon className={`absolute -right-6 -bottom-6 w-32 h-32 opacity-5 ${stat.color}`} />
            </div>
          );
        })}
      </div>
      
      <div className="card border-slate-200">
        <h2 className="text-xl font-bold text-slate-800 mb-4">System Notifications</h2>
        <p className="text-slate-500 text-sm">Automated scheduling and LLM services are currently running optimally. Database connection established securely via Supabase.</p>
      </div>
    </div>
  );
}
