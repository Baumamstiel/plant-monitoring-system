import { useState } from 'react';
import { supabase } from '../supabaseClient';

export default function AddPlant({ onCreated }) {
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function createPlant() {
    if (!name.trim()) return;
    setLoading(true);
    setError('');
    const { data: sessionData } = await supabase.auth.getUser();
    const user = sessionData.user;
    if (!user) {
      setError('Not signed in');
      setLoading(false);
      return;
    }
    const { error: err } = await supabase
      .from('plants')
      .insert({ name: name.trim(), owner_id: user.id });
    setLoading(false);
    if (err) setError(err.message);
    else {
      setName('');
      onCreated && onCreated();
    }
  }

  return (
    <div style={{ marginTop: 16, padding: 12, border: '1px solid #eee', borderRadius: 8 }}>
      <h3>Add Plant</h3>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <input placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} />
        <button onClick={createPlant} disabled={loading}>{loading ? 'Creating...' : 'Create'}</button>
        {error && <span style={{ color: 'crimson' }}>{error}</span>}
      </div>
    </div>
  );
}
