import React, { useState } from 'react';

export default function SymptomForm({ onSubmit, loading }) {
  const [symptoms, setSymptoms] = useState('');
  return (
    <form onSubmit={e => { e.preventDefault(); onSubmit(symptoms); }}>
      <textarea 
        value={symptoms} 
        onChange={e => setSymptoms(e.target.value)} 
        className="input mb-6 resize-none" 
        rows={5} 
        placeholder="E.g., I've had a persistent headache for 3 days and feel slightly dizzy when standing up..." 
        required 
      />
      <button type="submit" disabled={loading} className="btn-primary w-full py-3 shadow-blue-500/20">
        {loading ? 'Finalizing your booking...' : 'Confirm Appointment'}
      </button>
    </form>
  );
}
