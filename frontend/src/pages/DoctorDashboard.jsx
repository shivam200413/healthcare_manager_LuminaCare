import React, { useState, useEffect } from 'react';
import { doctorAPI } from '../api/client.js';
import { Sparkles, Clock, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../App.jsx';

export default function DoctorDashboard() {
  const { user } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const date = new Date().toISOString().split('T')[0];
  
  useEffect(() => { 
    doctorAPI.getQueue(date).then(res => setAppointments(res.appointments || [])); 
  }, [date]);

  return (
    <div className="max-w-5xl mx-auto py-10 px-4">
      <div className="mb-8 border-b border-slate-200 pb-6 flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 mb-1">Good Morning, Dr. {user?.name.split(' ').pop()}</h1>
          <p className="text-slate-500">You have {appointments.length} patients scheduled for today ({new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric' })}).</p>
        </div>
      </div>

      <div className="space-y-6">
        {appointments.map((a, index) => (
          <div key={a.id} className="card flex flex-col md:flex-row gap-6 hover:shadow-md transition-shadow">
            <div className="md:w-48 flex-shrink-0">
              <div className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-1">Appointment {index + 1}</div>
              <div className="text-2xl font-bold text-slate-900 flex items-center gap-2">
                <Clock className="w-5 h-5 text-blue-500" /> {a.start_time?.slice(0,5)}
              </div>
              <div className="mt-4">
                <span className={`badge ${a.urgency_level === 'High' ? 'badge-red' : a.urgency_level === 'Medium' ? 'badge-yellow' : 'badge-green'}`}>
                  {a.urgency_level} Urgency
                </span>
              </div>
            </div>
            
            <div className="flex-1 border-t md:border-t-0 md:border-l border-slate-100 md:pl-6 pt-4 md:pt-0">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-xl font-bold text-slate-900">{a.patient_name}</h3>
                  <p className="text-sm text-slate-500">Contact: {a.patient_email}</p>
                </div>
                <button className="btn-secondary text-sm hidden md:flex"><CheckCircle2 className="w-4 h-4" /> Start Visit</button>
              </div>
              
              {a.pre_visit_summary && (
                <div className="bg-amber-50/50 border border-amber-100 rounded-xl p-4 mt-5">
                  <div className="flex items-center gap-1.5 text-amber-700 font-bold text-sm mb-2">
                    <Sparkles className="w-4 h-4" /> AI Pre-Visit Brief
                  </div>
                  <p className="text-sm text-slate-800 leading-relaxed mb-3">{a.pre_visit_summary}</p>
                  
                  {a.suggested_questions && a.suggested_questions.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-amber-200/50">
                      <p className="text-xs font-bold text-amber-700 uppercase tracking-wider mb-2">Suggested Questions</p>
                      <ul className="list-disc list-inside text-sm text-slate-700 space-y-1">
                        {a.suggested_questions.map((q, i) => <li key={i}>{q}</li>)}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        ))}
        {appointments.length === 0 && (
          <div className="text-center py-12">
            <h3 className="text-lg font-bold text-slate-400">Your queue is empty for today.</h3>
          </div>
        )}
      </div>
    </div>
  );
}
