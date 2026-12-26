import React, { useState } from 'react';
import { useApp } from '../lib/store.jsx';
import { BrandLogo } from './Icons.jsx';

export function AuthScreen() {
  const { signIn, signUp, resetPassword, toast } = useApp();
  const [mode, setMode] = useState('signin'); // signin | signup | reset
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(''); setInfo(''); setBusy(true);
    try {
      if (mode === 'signin') {
        await signIn(email.trim(), password);
      } else if (mode === 'signup') {
        await signUp(email.trim(), password, fullName.trim());
        setInfo('Account created! Check your email if confirmation is enabled, or sign in now.');
        setMode('signin');
        toast('Account created', 'success');
      } else {
        await resetPassword(email.trim());
        setInfo('Password reset link sent to your email.');
      }
    } catch (err) {
      setError(err.message || 'Authentication error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-page">
      <form className="auth-card" onSubmit={handleSubmit}>
        <div className="row" style={{ gap: 12 }}>
          <div className="brand-mark"><BrandLogo size={26} /></div>
          <div>
            <div className="fw-700 fs-lg">Wow Kids</div>
            <div className="fs-xs text-muted">Preschool &amp; Daycare Fee Manager</div>
          </div>
        </div>

        <div>
          <h2 style={{ margin: 0, fontSize: '1.15rem' }}>
            {mode === 'signin' ? 'Sign in to your account' : mode === 'signup' ? 'Create an account' : 'Reset password'}
          </h2>
          <p className="fs-xs text-muted mt-1" style={{ marginBottom: 0 }}>
            {mode === 'signup'
              ? 'First user becomes Admin. Parents should use the email registered on their child profile.'
              : 'Staff manage fees & receipts; parents view only their own child.'}
          </p>
        </div>

        {error && <div className="badge badge-error" style={{ whiteSpace: 'normal', padding: '8px 12px', borderRadius: 8 }}>{error}</div>}
        {info && <div className="badge badge-success" style={{ whiteSpace: 'normal', padding: '8px 12px', borderRadius: 8 }}>{info}</div>}

        <div className="stack-sm">
          {mode === 'signup' && (
            <label className="field">
              <span>Full Name</span>
              <input className="input" required value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="e.g. Priya Sharma" />
            </label>
          )}
          <label className="field">
            <span>Email Address</span>
            <input className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
          </label>
          {mode !== 'reset' && (
            <label className="field">
              <span>Password</span>
              <input className="input" type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 6 characters" />
            </label>
          )}
        </div>

        <button className="btn btn-primary w-full" type="submit" disabled={busy}>
          {busy ? 'Please wait…' : mode === 'signin' ? 'Sign In' : mode === 'signup' ? 'Create Account' : 'Send Reset Link'}
        </button>

        <div className="row-between fs-xs">
          {mode === 'signin' ? (
            <>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => { setMode('reset'); setError(''); }}>Forgot password?</button>
              <button type="button" className="btn btn-ghost btn-sm text-primary" onClick={() => { setMode('signup'); setError(''); }}>Create account</button>
            </>
          ) : (
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => { setMode('signin'); setError(''); }}>← Back to Sign In</button>
          )}
        </div>
      </form>
    </div>
  );
}
