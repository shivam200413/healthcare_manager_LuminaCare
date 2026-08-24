import React, { useState, useEffect } from 'react';
import { appointmentAPI } from '../api/client.js';
import { CalendarDays, Clock, Sparkles, FileText, Activity, ShieldCheck, HeartPulse } from 'lucide-react';
import { useAuth } from '../App.jsx';

export default function PatientDashboard() {
  const { user } = useAuth();
  const [appointments, setAppointments] = useState([]);
  
  useEffect(() => { 
    appointmentAPI.getMyAppointments().then(res => setAppointments(res.appointments || [])); 
  }, []);

  return (
    <div className="max-w-6xl mx-auto py-10 px-4 flex flex-col lg:flex-row gap-8">
      
      {/* Main Content Area */}
      <div className="flex-1">
        <div className="flex justify-between items-end mb-8">
          <div>
            <h1 className="text-3xl font-bold text-slate-900 mb-2">Hello, {user?.name.split(' ')[0]} 👋</h1>
            <p className="text-slate-500">Here is your upcoming schedule and medical history.</p>
          </div>
        </div>

        {appointments.length === 0 ? (
          <div className="card text-center py-20 bg-slate-50 border-dashed border-2 border-slate-200">
            <div className="w-20 h-20 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <CalendarDays className="w-10 h-10 text-blue-500" />
            </div>
            <h3 className="text-xl font-bold text-slate-800 mb-2">No upcoming visits</h3>
            <p className="text-slate-500 mb-8 max-w-sm mx-auto">You have no appointments scheduled. Prioritize your health and book a consultation today.</p>
            <a href="/book" className="btn-primary shadow-blue-500/25 px-8">Consult a Specialist</a>
          </div>
        ) : (
          <div className="grid gap-6">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-800">Your Consultations</h2>
              <a href="/book" className="btn-primary text-sm shadow-blue-500/25">Book Another Visit</a>
            </div>
            {appointments.map(a => (
              <div key={a.id} className="card p-0 overflow-hidden flex flex-col sm:flex-row border-slate-200 shadow-sm hover:shadow-md transition-shadow">
                <div className="bg-slate-50 p-6 sm:w-64 border-r border-slate-200 flex flex-col justify-center relative overflow-hidden">
                  <div className="absolute -right-4 -top-4 text-slate-200/50">
                    <CalendarDays className="w-32 h-32" />
                  </div>
                  <div className="relative z-10">
                    <div className="flex items-center gap-2 text-slate-500 text-sm font-semibold mb-2">
                      <CalendarDays className="w-4 h-4 text-blue-500" />
                      {new Date(a.appointment_date).toLocaleDateString('en-IN', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
                    </div>
                    <div className="text-3xl font-bold text-slate-900 mb-3 flex items-center gap-2">
                      <Clock className="w-6 h-6 text-slate-400" /> {a.start_time?.slice(0,5)}
                    </div>
                    <div>
                      <span className={`badge ${a.status === 'confirmed' ? 'badge-blue' : a.status === 'completed' ? 'badge-green' : 'badge-gray'}`}>
                        {a.status.toUpperCase()}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="p-6 flex-1 bg-white">
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h3 className="font-bold text-xl text-slate-900 mb-1">Dr. {a.doctor_name}</h3>
                      <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 bg-blue-50 px-2.5 py-1 rounded-md">
                        <Activity className="w-4 h-4" /> {a.specialisation}
                      </span>
                    </div>
                  </div>
                  
                  {a.status === 'completed' && a.post_visit_summary ? (
                    <div className="bg-emerald-50/50 border border-emerald-100 rounded-xl p-5 mt-4">
                      <div className="flex items-center gap-2 text-emerald-700 font-bold text-sm mb-3">
                        <FileText className="w-4 h-4" /> Doctor's Follow-up Plan
                      </div>
                      <p className="text-sm text-slate-700 leading-relaxed font-medium">{a.post_visit_summary}</p>
                    </div>
                  ) : a.pre_visit_summary && (
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 mt-4">
                      <div className="flex items-center gap-2 text-slate-700 font-bold text-sm mb-2">
                        <Sparkles className="w-4 h-4 text-blue-500" /> Symptoms Reported
                      </div>
                      <p className="text-sm text-slate-600 italic leading-relaxed">"{a.chief_complaint}"</p>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Sidebar Area */}
      <div className="lg:w-80 space-y-6">
        <div className="card bg-gradient-to-br from-blue-600 to-indigo-700 text-white border-none shadow-blue-500/30">
          <HeartPulse className="w-8 h-8 mb-4 text-blue-200" />
          <h3 className="text-lg font-bold mb-2">Need Urgent Care?</h3>
          <p className="text-blue-100 text-sm mb-6 leading-relaxed">If you are experiencing a medical emergency, please visit the nearest hospital or call emergency services immediately.</p>
          <div className="bg-white/20 rounded-lg p-3 text-center font-bold text-lg backdrop-blur-sm border border-white/30">
            Call 112 / 108
          </div>
        </div>

        <div className="card border-slate-200 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <ShieldCheck className="w-5 h-5 text-emerald-500" />
            <h3 className="font-bold text-slate-800">Health Tips</h3>
          </div>
          <ul className="space-y-4 text-sm text-slate-600">
            <li className="flex gap-3">
              <span className="w-1.5 h-1.5 rounded-full bg-blue-500 mt-1.5 flex-shrink-0"></span>
              <span>Stay hydrated! Drink at least 8 glasses of water daily.</span>
            </li>
            <li className="flex gap-3">
              <span className="w-1.5 h-1.5 rounded-full bg-blue-500 mt-1.5 flex-shrink-0"></span>
              <span>Maintain a balanced diet rich in local Indian greens and pulses.</span>
            </li>
            <li className="flex gap-3">
              <span className="w-1.5 h-1.5 rounded-full bg-blue-500 mt-1.5 flex-shrink-0"></span>
              <span>Aim for 30 minutes of brisk walking or yoga every day.</span>
            </li>
          </ul>
        </div>
      </div>
      
    </div>
  );
}
