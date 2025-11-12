import { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';

export default function SensorConfig({ plantId }) {
  const [weightDry, setWeightDry] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!plantId) return;
    let isMounted = true;
    async function load() {
      const { data, error } = await supabase
        .from('sensor_config')
        .select('weight_dry')
        .eq('plant_id', plantId)
        .maybeSingle();
      if (!isMounted) return;
      if (!error && data) {
        setWeightDry(data.weight_dry ?? '');
      } else {
        setWeightDry('');
      }
    }
    load();
    return () => { isMounted = false; };
  }, [plantId]);

  async function save() {
    if (!plantId) return;
    setSaving(true);
    setMessage('');
    const payload = {
      plant_id: plantId,
      weight_dry: weightDry === '' ? null : Number(weightDry),
    };
    const { error } = await supabase.from('sensor_config').upsert(payload);
    setSaving(false);
    setMessage(error ? error.message : 'Saved');
  }

  return (
    <div style={{ marginTop: 16, padding: 12, border: '1px solid #eee', borderRadius: 8 }}>
      <h3>Sensor config (weight-based)</h3>
      <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
        <label>Dry weight (g):</label>
        <input type="number" value={weightDry} onChange={(e) => setWeightDry(e.target.value)} style={{ width: 120 }} />
        <button onClick={save} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
        {message && <span>{message}</span>}
      </div>
    </div>
  );
}
