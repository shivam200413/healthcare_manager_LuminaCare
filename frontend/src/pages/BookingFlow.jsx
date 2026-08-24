import React, { useState } from 'react';
import DoctorSearch from '../components/DoctorSearch.jsx';
import SlotPicker from '../components/SlotPicker.jsx';
import SymptomForm from '../components/SymptomForm.jsx';
import { appointmentAPI } from '../api/client.js';
import { CheckCircle2, CalendarHeart } from 'lucide-react';

export default function BookingFlow() {
  const [step, setStep] = useState(1);
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [loading, setLoading] = useState(false);

  const hold = async () => {
    if(!selectedSlot) return;
    setLoading(true);
    try {
      await appointmentAPI.hold(selectedSlot.id);
      setStep(3);
    } catch (err) { 
      alert(err.error || 'That slot might have just been taken. Please choose another.'); 
    } finally { setLoading(false); }
  };

  const confirm = async (symptoms) => {
    setLoading(true);
    try {
      await appointmentAPI.confirm({ slotId: selectedSlot.id, symptoms });
      setStep(4);
    } catch (err) { 
      alert(err.error || 'Oops, something went wrong confirming your booking.'); 
    } finally { setLoading(false); }
  };

  return (
    <div className="max-w-4xl mx-auto py-10 px-4">
      <div className="mb-10 text-center">
        <h1 className="text-3xl font-bold text-slate-900 mb-3">Book Your Visit</h1>
        <p className="text-slate-500">We'll help you find the right care in just a few steps.</p>
      </div>

      <div className="flex justify-center mb-10">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <span className={`px-3 py-1 rounded-full ${step >= 1 ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-400'}`}>1. Choose Doctor</span>
          <span className="w-8 h-px bg-slate-200"></span>
          <span className={`px-3 py-1 rounded-full ${step >= 2 ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-400'}`}>2. Pick Time</span>
          <span className="w-8 h-px bg-slate-200"></span>
          <span className={`px-3 py-1 rounded-full ${step >= 3 ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-400'}`}>3. Details</span>
        </div>
      </div>

      {step === 1 && (
        <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
          <DoctorSearch onSelect={setSelectedDoctor} selectedDoctor={selectedDoctor} />
          <div className="mt-8 flex justify-end border-t border-slate-200 pt-6">
            <button disabled={!selectedDoctor} onClick={()=>setStep(2)} className="btn-primary px-8">Continue to Schedule</button>
          </div>
        </div>
      )}
      
      {step === 2 && (
        <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 card max-w-2xl mx-auto">
          <h2 className="text-xl font-bold mb-6 flex items-center gap-2"><CalendarHeart className="text-blue-500" /> When would you like to come in?</h2>
          <SlotPicker doctorId={selectedDoctor.user_id} onSlotSelect={setSelectedSlot} selectedSlot={selectedSlot} />
          <div className="mt-8 flex justify-between border-t border-slate-100 pt-6">
            <button onClick={()=>setStep(1)} className="btn-secondary">Back</button>
            <button disabled={!selectedSlot || loading} onClick={hold} className="btn-primary px-8">{loading ? 'Securing slot...' : 'Reserve this time'}</button>
          </div>
        </div>
      )}
      
      {step === 3 && (
        <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 card max-w-2xl mx-auto">
          <h2 className="text-xl font-bold mb-2">How are you feeling?</h2>
          <p className="text-slate-500 text-sm mb-6">Briefly describe your symptoms. Our AI will securely organize this for Dr. {selectedDoctor.name.split(' ')[1] || selectedDoctor.name} to review before you arrive.</p>
          <SymptomForm onSubmit={confirm} loading={loading} />
          <button onClick={()=>setStep(2)} className="text-sm font-semibold text-slate-400 hover:text-slate-600 mt-4">Go back</button>
        </div>
      )}
      
      {step === 4 && (
        <div className="animate-in zoom-in duration-500 card max-w-md mx-auto text-center py-12">
          <div className="w-20 h-20 bg-teal-50 rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle2 className="w-10 h-10 text-teal-500" />
          </div>
          <h2 className="text-2xl font-bold text-slate-900 mb-2">You're all set!</h2>
          <p className="text-slate-500 mb-8">Your appointment is confirmed. We've sent a calendar invite and email with the details.</p>
          <a href="/patient" className="btn-primary shadow-blue-500/25">View My Care Plan</a>
        </div>
      )}
    </div>
  );
}
