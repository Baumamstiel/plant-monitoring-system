import { useState } from 'react';

export default function PlantSelector({ value, onChange, options = [] }) {
  const [customId, setCustomId] = useState('');

  return (
    <div style={{ display: 'flex', gap: 8, alignItems: 'center', padding: 12 }}>
      <label>Plant:</label>
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((opt) => (
          <option key={opt} value={opt}>{opt}</option>
        ))}
      </select>
      <input
        placeholder="or enter plantId"
        value={customId}
        onChange={(e) => setCustomId(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && customId.trim()) onChange(customId.trim());
        }}
        style={{ width: 180 }}
      />
      <button onClick={() => customId.trim() && onChange(customId.trim())}>Use</button>
    </div>
  );
}


