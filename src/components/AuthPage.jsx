import React, { useState } from 'react';
import {
  auth,
  GoogleAuthProvider,
  isFirebaseConfigured
} from '../firebase';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup
} from 'firebase/auth';

export default function AuthPage({ onContinueOffline, onAuthSuccess }) {
  const [mode, setMode] = useState('login'); // login | signup
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email || !password) {
      setError('Please enter both email and password');
      return;
    }
    setLoading(true);
    try {
      if (mode === 'login') {
        await signInWithEmailAndPassword(auth, email, password);
      } else {
        await createUserWithEmailAndPassword(auth, email, password);
      }
      onAuthSuccess();
    } catch (err) {
      setError(err.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError('');
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
      onAuthSuccess();
    } catch (err) {
      setError(err.message || 'Google Sign-In failed');
    }
  };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '100vh',
        padding: '32px 24px',
        color: 'var(--paper)',
        textAlign: 'center',
        maxWidth: '420px',
        margin: '0 auto'
      }}
    >
      <div class="stamp-mark">₹</div>
      <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '24px', margin: '0 0 8px' }}>
        {mode === 'login' ? 'Welcome Back' : 'Create Account'}
      </h1>
      <p style={{ fontFamily: 'var(--font-body)', fontSize: '13.5px', color: '#C9BE9E', margin: '0 0 24px', lineHeight: '1.5' }}>
        {mode === 'login'
          ? 'Log in to sync your personal ledger across all your devices.'
          : 'Sign up to store your personal ledger safely in the cloud.'}
      </p>

      <div
        style={{
          background: 'rgba(239,230,201,0.04)',
          border: '1px solid rgba(239,230,201,0.15)',
          borderRadius: '16px',
          padding: '24px',
          boxShadow: '0 8px 24px rgba(0,0,0,0.3)',
          width: '100%'
        }}
      >
        {error && (
          <div style={{ color: '#E08669', fontSize: '12.5px', marginBottom: '12px', fontFamily: 'var(--font-mono)' }}>
            {error}
          </div>
        )}

        {isFirebaseConfigured ? (
          <>
            <form onSubmit={handleSubmit}>
              <div class="form-group" style={{ textAlign: 'left' }}>
                <label style={{ color: 'var(--brass)' }}>Email Address</label>
                <input
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  style={{
                    background: 'rgba(239,230,201,0.06)',
                    color: 'var(--paper)',
                    borderColor: 'rgba(239,230,201,0.25)'
                  }}
                  required
                />
              </div>

              <div class="form-group" style={{ textAlign: 'left' }}>
                <label style={{ color: 'var(--brass)' }}>Password</label>
                <input
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  style={{
                    background: 'rgba(239,230,201,0.06)',
                    color: 'var(--paper)',
                    borderColor: 'rgba(239,230,201,0.25)'
                  }}
                  required
                />
              </div>

              <button
                type="submit"
                class="btn-primary"
                disabled={loading}
                style={{ maxWidth: 'none', width: '100%', marginTop: '6px' }}
              >
                {loading ? 'Please wait...' : mode === 'login' ? 'Log in' : 'Create Account'}
              </button>
            </form>

            <div style={{ margin: '16px 0', borderBottom: '1px dashed rgba(239,230,201,0.2)' }}></div>

            <button
              type="button"
              onClick={handleGoogleSignIn}
              style={{
                width: '100%',
                padding: '11px',
                borderRadius: '9px',
                border: '1px solid rgba(239,230,201,0.25)',
                background: 'rgba(239,230,201,0.08)',
                color: 'var(--paper)',
                fontSize: '13.5px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '10px'
              }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24">
                <path fill="#EA4335" d="M12 5c1.6 0 3 .6 4.1 1.6l3.1-3.1C17.3 1.7 14.8 1 12 1 7.4 1 3.5 3.6 1.6 7.4l3.7 2.9C6.2 7.3 8.9 5 12 5z" />
                <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.7l3.7 2.9c2.2-2 3.7-5 3.7-8.8z" />
                <path fill="#FBBC05" d="M5.3 14.8c-.3-.8-.4-1.8-.4-2.8s.1-2 .4-2.8L1.6 6.3C.6 8.3 0 10.6 0 13s.6 4.7 1.6 6.7l3.7-2.9z" />
                <path fill="#34A853" d="M12 23c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3.1 0-5.8-2.3-6.7-5.3L1.6 16c1.9 3.8 5.8 7 10.4 7z" />
              </svg>
              Sign in with Google
            </button>

            <button
              type="button"
              onClick={() => setMode(mode === 'login' ? 'signup' : 'login')}
              style={{
                marginTop: '18px',
                background: 'none',
                border: 'none',
                color: '#C9BE9E',
                fontSize: '12.5px',
                textDecoration: 'underline',
                cursor: 'pointer'
              }}
            >
              {mode === 'login' ? 'Need an account? Sign up' : 'Already have an account? Log in'}
            </button>
          </>
        ) : (
          <p style={{ fontSize: '13px', color: '#C9BE9E' }}>
            Firebase environment variables not set yet. You can continue in Local Storage mode.
          </p>
        )}

        <div style={{ marginTop: '16px', paddingTop: '16px', borderTop: '1px dashed rgba(239,230,201,0.2)' }}>
          <button
            type="button"
            class="btn-secondary"
            onClick={onContinueOffline}
            style={{ width: '100%', maxWidth: 'none' }}
          >
            Continue in Local / Offline Mode
          </button>
        </div>
      </div>
    </div>
  );
}
