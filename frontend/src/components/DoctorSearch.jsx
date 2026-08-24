import React, { useState, useEffect } from 'react';
import { doctorAPI } from '../api/client.js';
import DoctorCard from './DoctorCard.jsx';

export default function DoctorSearch({ onSelect, selectedDoctor }) {
  const [doctors, setDoctors] = useState([]);
  useEffect(() => { doctorAPI.getAll().then(res => setDoctors(res.doctors || [])); }, []);
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {doctors.map(d => <DoctorCard key={d.user_id} doctor={d} onSelect={onSelect} selected={selectedDoctor?.user_id === d.user_id} />)}
    </div>
  );
}
