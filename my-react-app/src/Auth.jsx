import { useEffect, useState } from 'react';
import { supabase } from './supabaseClient';

export default function Auth({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let isMounted = true;
    supabase.auth.getUser().then(({ data }) => {
      if (!isMounted) return;
      setUser(data.user ?? null);
      setLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });
    return () => {
      isMounted = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  async function handleSignIn(e) {
    e.preventDefault();
    setError('');
    try {
      const { error: err } = await supabase.auth.signInWithPassword({ email, password });
      if (err) throw err;
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleSignUp(e) {
    e.preventDefault();
    setError('');
    try {
      const { error: err } = await supabase.auth.signUp({ email, password });
      if (err) throw err;
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleSignOut() {
    await supabase.auth.signOut();
  }

  if (loading) return <div>Loading...</div>;

  if (!user) {
    return (
      <div style={{ maxWidth: 360, margin: '40px auto', padding: 16, border: '1px solid #ddd', borderRadius: 8 }}>
        <h2>Login</h2>
        <form onSubmit={handleSignIn}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <input placeholder="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            <input placeholder="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            {error && <div style={{ color: 'crimson' }}>{error}</div>}
            <button type="submit">Sign in</button>
            <button type="button" onClick={handleSignUp}>Create account</button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 16px', borderBottom: '1px solid #eee' }}>
        <div>Signed in as {user.email}</div>
        <button onClick={handleSignOut}>Sign out</button>
      </div>
      <div>{children}</div>
    </div>
  );
}


