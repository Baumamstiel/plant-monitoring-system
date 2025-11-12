import { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';

export default function PumpControl({ plantId }) {
  const [targetWeight, setTargetWeight] = useState('');
  const [commands, setCommands] = useState([]);
  const [sending, setSending] = useState(false);
  const [savingTarget, setSavingTarget] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  useEffect(() => {
    if (!plantId) return;
    let isMounted = true;
    async function load() {
      // load current target from sensor_config
      const { data: cfg } = await supabase
        .from('sensor_config')
        .select('target_weight')
        .eq('plant_id', plantId)
        .maybeSingle();
      if (isMounted && cfg) setTargetWeight(cfg.target_weight ?? '');

      const { data, error } = await supabase
        .from('pump_commands')
        .select('id, plant_id, action, target_weight, created_at')
        .eq('plant_id', plantId)
        .order('created_at', { ascending: false })
        .limit(20);
      if (!isMounted) return;
      if (!error && data) setCommands(data);
    }
    load();

    const channel = supabase
      .channel('realtime:public:pump_commands')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'pump_commands', filter: `plant_id=eq.${plantId}` }, (payload) => {
        setCommands((prev) => [payload.new, ...prev].slice(0, 20));
      })
      .subscribe();

    return () => {
      isMounted = false;
      supabase.removeChannel(channel);
    };
  }, [plantId]);

  async function send(action) {
    if (!plantId) return;
    setSending(true);
    const { error } = await supabase
      .from('pump_commands')
      .insert({ plant_id: plantId, action, target_weight: targetWeight === '' ? null : Number(targetWeight) });
    setSending(false);
    if (error) alert(error.message);
  }

  async function saveTarget() {
    if (!plantId) return;
    setSavingTarget(true);
    setStatusMsg('');
    const payload = {
      plant_id: plantId,
      target_weight: targetWeight === '' ? null : Number(targetWeight),
    };
    const { error } = await supabase.from('sensor_config').upsert(payload);
    setSavingTarget(false);
    setStatusMsg(error ? error.message : 'Saved');
  }

  return (
    <div style={{ marginTop: 16, padding: 12, border: '1px solid #eee', borderRadius: 8 }}>
      <h3>Pump control (weight-based)</h3>
      <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap', marginBottom: 8 }}>
        <label>Target weight (g):</label>
        <input type="number" value={targetWeight} onChange={(e) => setTargetWeight(e.target.value)} style={{ width: 140 }} />
        <button onClick={saveTarget} disabled={savingTarget}>{savingTarget ? 'Saving...' : 'Save target'}</button>
        {statusMsg && <span>{statusMsg}</span>}
        <button onClick={() => send('on')} disabled={sending}>Pump ON</button>
        <button onClick={() => send('off')} disabled={sending}>Pump OFF</button>
      </div>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr>
            <th style={{ textAlign: 'left', borderBottom: '1px solid #ddd', padding: 8 }}>Time</th>
            <th style={{ textAlign: 'left', borderBottom: '1px solid #ddd', padding: 8 }}>Action</th>
            <th style={{ textAlign: 'right', borderBottom: '1px solid #ddd', padding: 8 }}>Target weight (g)</th>
          </tr>
        </thead>
        <tbody>
          {commands.map((c) => (
            <tr key={c.id}>
              <td style={{ padding: 8 }}>{new Date(c.created_at).toLocaleString()}</td>
              <td style={{ padding: 8 }}>{c.action}</td>
              <td style={{ textAlign: 'right', padding: 8 }}>{c.target_weight ?? ''}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
