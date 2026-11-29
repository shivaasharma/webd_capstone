import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function AuthPage({ register = false }) {
  const { login, register: createAccount } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState(''); const [email, setEmail] = useState(''); const [password, setPassword] = useState('');
  const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault(); setBusy(true); setError('');
    try { if (register) await createAccount(name, email, password); else await login(email, password); navigate('/'); }
    catch (err) { setError(err.message); } finally { setBusy(false); }
  }
  return <main className="auth-page"><div className="auth-left"><Link to="/login" className="brand"><span className="brand-mark">S</span><span>SyllabusTrack</span></Link><div className="auth-pitch"><span className="eyebrow">A LITTLE MORE ON TRACK</span><h1>Make room for<br/><em>what’s next.</em></h1><p>Your syllabus, your pace. See what’s covered, plan what comes next, and walk into exams feeling ready.</p><div className="mini-progress"><span>YOUR PROGRESS, AT A GLANCE</span><div className="mini-bar"><i/></div><small>One topic at a time adds up.</small></div></div><div className="auth-foot">A calmer way to stay on top of class.</div></div>
    <section className="auth-form-wrap"><div className="auth-form"><div className="mobile-brand"><span className="brand-mark">S</span> SyllabusTrack</div><span className="eyebrow">{register ? 'YOUR NEXT CHAPTER' : 'WELCOME BACK'}</span><h2>{register ? 'Let’s get started.' : 'Good to see you.'}</h2><p>{register ? 'Create your student account in just a moment.' : 'Sign in to pick up where you left off.'}</p>
      <form onSubmit={submit}>{register && <label>Your name<input value={name} onChange={(e)=>setName(e.target.value)} placeholder="e.g. Sam Taylor" autoComplete="name" required minLength="2"/></label>}<label>School email<input type="email" value={email} onChange={(e)=>setEmail(e.target.value)} placeholder="you@school.edu" autoComplete="email" required/></label><label>Password<input type="password" value={password} onChange={(e)=>setPassword(e.target.value)} placeholder={register ? 'At least 8 characters' : 'Your password'} autoComplete={register ? 'new-password' : 'current-password'} minLength={register ? 8 : 1} required/></label>{error && <div className="alert">{error}</div>}<button className="button primary full" disabled={busy}>{busy ? 'Just a moment…' : register ? 'Create account' : 'Sign in'}<span>↗</span></button></form>
      <div className="auth-switch">{register ? 'Already have an account?' : 'New to SyllabusTrack?'} <Link to={register ? '/login' : '/register'}>{register ? 'Sign in' : 'Create an account'}</Link></div><div className="secure-note"><span>✳</span> Your learning data stays yours.</div></div></section></main>;
}
