import React, { useState, useEffect } from 'react';
import { doctorAPI } from '../api/client.js';

export default function SlotPicker({ doctorId, onSlotSelect, selectedSlot }) {
  const [slots, setSlots] = useState([]);
  const date = new Date().toISOString().split('T')[0];
  
  useEffect(() => {
    if (doctorId) doctorAPI.getSlots(doctorId, date).then(res => setSlots(res.slots || []));
  }, [doctorId, date]);

  return (
    <div className="grid grid-cols-4 gap-2">
      {slots.map(s => (
        <button key={s.id} onClick={() => onSlotSelect(s)} className={`p-2 rounded border ${selectedSlot?.id === s.id ? 'bg-primary-600 text-white' : 'bg-white'}`}>
          {s.start_time.slice(0,5)}
        </button>
      ))}
    </div>
  );
}
