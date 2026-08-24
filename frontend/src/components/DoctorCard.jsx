import React from 'react';
import { User, Clock, IndianRupee, Stethoscope, GraduationCap } from 'lucide-react';

export default function DoctorCard({ doctor, onSelect, selected }) {
  return (
    <div 
      onClick={() => onSelect && onSelect(doctor)} 
      className={`card cursor-pointer transition-all flex flex-col h-full ${selected ? 'ring-2 ring-blue-500 border-transparent bg-blue-50/40' : 'hover:-translate-y-1'}`}
    >
      <div className="flex items-start gap-4 mb-4">
        <div className="w-16 h-16 bg-gradient-to-br from-blue-100 to-blue-50 rounded-2xl flex items-center justify-center flex-shrink-0 border border-blue-200/50 shadow-sm">
          <User className="w-8 h-8 text-blue-600" />
        </div>
        <div className="flex-1">
          <h3 className="font-bold text-lg text-slate-900 leading-tight">{doctor.name}</h3>
          <div className="flex items-center gap-1.5 text-blue-600 mt-1">
            <Stethoscope className="w-4 h-4" />
            <span className="text-sm font-semibold">{doctor.specialisation}</span>
          </div>
          <div className="flex items-center gap-1.5 text-slate-500 mt-1.5">
            <GraduationCap className="w-3.5 h-3.5" />
            <span className="text-xs font-medium">{doctor.qualification}</span>
          </div>
        </div>
      </div>
      
      {doctor.bio && (
        <p className="text-sm text-slate-500 line-clamp-2 mb-5 flex-grow leading-relaxed">
          {doctor.bio}
        </p>
      )}
      
      <div className="mt-auto pt-4 border-t border-slate-100/80 flex flex-wrap gap-3 text-sm text-slate-600 font-medium">
        <div className="flex items-center gap-1.5 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200/60 shadow-sm">
          <Clock className="w-4 h-4 text-blue-500" /> {doctor.slot_duration_minutes} min visit
        </div>
        <div className="flex items-center gap-1 bg-emerald-50 text-emerald-700 px-3 py-1.5 rounded-lg border border-emerald-100 shadow-sm">
          <IndianRupee className="w-4 h-4" /> <span className="font-bold">{doctor.consultation_fee}</span>
        </div>
        <div className="flex items-center gap-1.5 bg-indigo-50 text-indigo-700 px-3 py-1.5 rounded-lg border border-indigo-100 shadow-sm">
          <span className="text-xs font-bold">{doctor.experience_years} Yrs Exp</span>
        </div>
      </div>
    </div>
  );
}
