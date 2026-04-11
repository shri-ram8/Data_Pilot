import React, { useState } from 'react';
import './AuthPage.css';
import { apiLogin, apiRegister } from '../api';

/* ── tiny icons ── */
const EyeIcon = ({ open }) => open ? (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
    <circle cx="12" cy="12" r="3"/>
  </svg>
) : (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/>
    <line x1="1" y1="1" x2="23" y2="23"/>
  </svg>
);

const GoogleIcon = () => (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="none">
    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
  </svg>
);

const GithubIcon = () => (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2z"/>
  </svg>
);

function getPasswordStrength(pw) {
  if (!pw) return 0;
  let score = 0;
  if (pw.length >= 8) score++;
  if (/[A-Z]/.test(pw)) score++;
  if (/[0-9]/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  return score;
}

const STRENGTH_LABELS = ['', 'Weak', 'Fair', 'Good', 'Strong'];
const STRENGTH_CLASSES = ['', 'auth-strength--weak', 'auth-strength--fair', 'auth-strength--good', 'auth-strength--strong'];

export default function AuthPage({ onAuth }) {
  const [tab, setTab] = useState('login');
  const [showPw, setShowPw] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const [form, setForm] = useState({
    firstName: '', lastName: '', email: '', password: '', confirm: '', remember: false,
  });

  const set = (k) => (e) => {
    setError('');
    setForm(f => ({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  };

  const strength = getPasswordStrength(form.password);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    // ── client-side validation ──
    if (!form.email || !form.password) {
      setError('Please fill in all required fields.');
      return;
    }
    if (tab === 'signup') {
      if (!form.firstName) { setError('Please enter your first name.'); return; }
      if (form.password.length < 8) { setError('Password must be at least 8 characters.'); return; }
      if (form.password !== form.confirm) { setError('Passwords do not match.'); return; }
    }

    setLoading(true);

    if (tab === 'login') {
      // ── REAL LOGIN ──
      const { data, error: apiErr } = await apiLogin(form.email, form.password);
      setLoading(false);
      if (apiErr) { setError(apiErr); return; }
      // token is stored inside apiLogin automatically
      onAuth(data);
    } else {
      // ── REAL REGISTER ──
      const username = `${form.firstName} ${form.lastName}`.trim();
      const { error: apiErr } = await apiRegister(username, form.email, form.password);
      setLoading(false);
      if (apiErr) { setError(apiErr); return; }
      setSuccess(true);
    }
  };

  const switchTab = (t) => {
    setTab(t);
    setError('');
    setSuccess(false);
    setForm({ firstName: '', lastName: '', email: '', password: '', confirm: '', remember: false });
  };

  return (
    <div className="auth-page">
      {/* ── LEFT BRANDING ── */}
      <div className="auth-panel-left">
        <div className="auth-panel-left__geo1" />
        <div className="auth-panel-left__geo2" />

        <div className="auth-brand">
          <span className="auth-brand__icon">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"
                stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </span>
          <span className="auth-brand__name">DataSense</span>
        </div>

        <div className="auth-panel-left__body">
          <div className="auth-panel-left__tag">Self-Service Intelligence</div>
          <h2 className="auth-panel-left__h">
            Your data.<br />Your insights.<br />Instantly.
          </h2>
          <p className="auth-panel-left__sub">
        
          </p>

          <div className="auth-stats">
            <div>
              <div className="auth-stat__num"></div>
              <div className="auth-stat__label"></div>
            </div>
            <div>
              <div className="auth-stat__num">99%</div>
              <div className="auth-stat__label">Privacy retained</div>
            </div>
            <div>
              <div className="auth-stat__num">&lt;1s</div>
              <div className="auth-stat__label">Avg response time</div>
            </div>
          </div>
        </div>

        <div className="auth-panel-left__footer">
          © 2026 DataSense · Privacy-safe · Zero data retention
        </div>
      </div>

      {/* ── RIGHT FORM ── */}
      <div className="auth-panel-right">
        <div className="auth-form-wrap">
          {/* tabs */}
          <div className="auth-tabs">
            <button className={`auth-tab ${tab === 'login' ? 'auth-tab--active' : ''}`} onClick={() => switchTab('login')}>
              Sign in
            </button>
            <button className={`auth-tab ${tab === 'signup' ? 'auth-tab--active' : ''}`} onClick={() => switchTab('signup')}>
              Create account
            </button>
          </div>

          {success ? (
            <div className="auth-success">
              <div className="auth-success__icon">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <polyline points="20 6 9 17 4 12"/>
                </svg>
              </div>
              <div className="auth-success__title">Account created!</div>
              <p className="auth-success__sub">
                Welcome to DataSense. Sign in below to get started.
              </p>
              <button className="auth-submit" onClick={() => switchTab('login')} style={{ maxWidth: 240 }}>
                Go to Sign in
              </button>
            </div>
          ) : (
            <>
              <div className="auth-form-wrap__head">
                <div className="auth-form-wrap__title">
                  {tab === 'login' ? 'Welcome back' : 'Get started free'}
                </div>
                <p className="auth-form-wrap__sub">
                  {tab === 'login'
                    ? <><span>Don't have an account? </span><a onClick={() => switchTab('signup')}>Sign up free</a></>
                    : <><span>Already have an account? </span><a onClick={() => switchTab('login')}>Sign in</a></>
                  }
                </p>
              </div>

              {/* social buttons (UI only — hook up OAuth on backend if needed) */}
              <div className="auth-socials">
                <button type="button" className="auth-social-btn">
                  <GoogleIcon /> Google
                </button>
                <button type="button" className="auth-social-btn">
                  <GithubIcon /> GitHub
                </button>
              </div>

              <div className="auth-divider">or continue with email</div>

              {error && (
                <div className="auth-error" style={{ marginBottom: '1rem' }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="12" cy="12" r="10"/>
                    <line x1="12" y1="8" x2="12" y2="12"/>
                    <line x1="12" y1="16" x2="12.01" y2="16"/>
                  </svg>
                  {error}
                </div>
              )}

              <form className="auth-form" onSubmit={handleSubmit} noValidate>

                {/* name row (signup only) */}
                {tab === 'signup' && (
                  <div className="auth-field__row">
                    <div className="auth-field">
                      <label className="auth-label">First name</label>
                      <div className="auth-input-wrap">
                        <input
                          className="auth-input auth-input--no-icon"
                          type="text"
                          placeholder="Jane"
                          value={form.firstName}
                          onChange={set('firstName')}
                          autoComplete="given-name"
                        />
                      </div>
                    </div>
                    <div className="auth-field">
                      <label className="auth-label">Last name</label>
                      <div className="auth-input-wrap">
                        <input
                          className="auth-input auth-input--no-icon"
                          type="text"
                          placeholder="Smith"
                          value={form.lastName}
                          onChange={set('lastName')}
                          autoComplete="family-name"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* email */}
                <div className="auth-field">
                  <label className="auth-label">Email address</label>
                  <div className="auth-input-wrap">
                    <input
                      className="auth-input"
                      type="email"
                      placeholder="you@example.com"
                      value={form.email}
                      onChange={set('email')}
                      autoComplete="email"
                    />
                    <span className="auth-input-wrap__icon" style={{ pointerEvents: 'none' }}>
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                        <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
                        <polyline points="22,6 12,13 2,6"/>
                      </svg>
                    </span>
                  </div>
                </div>

                {/* password */}
                <div className="auth-field">
                  <label className="auth-label">Password</label>
                  <div className="auth-input-wrap">
                    <input
                      className="auth-input"
                      type={showPw ? 'text' : 'password'}
                      placeholder={tab === 'signup' ? 'Min. 8 characters' : 'Enter your password'}
                      value={form.password}
                      onChange={set('password')}
                      autoComplete={tab === 'login' ? 'current-password' : 'new-password'}
                    />
                    <span className="auth-input-wrap__icon">
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                        <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
                        <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
                      </svg>
                    </span>
                    <button type="button" className="auth-input-wrap__toggle" onClick={() => setShowPw(v => !v)}>
                      <EyeIcon open={showPw} />
                    </button>
                  </div>

                  {/* strength meter (signup only) */}
                  {tab === 'signup' && form.password && (
                    <div className="auth-strength">
                      <div className="auth-strength__bars">
                        {[1,2,3,4].map(i => (
                          <div
                            key={i}
                            className={`auth-strength__bar ${i <= strength ? `auth-strength__bar--filled ${STRENGTH_CLASSES[strength]}` : ''}`}
                          />
                        ))}
                      </div>
                      <span className="auth-strength__label">{STRENGTH_LABELS[strength]}</span>
                    </div>
                  )}
                </div>

                {/* confirm password (signup only) */}
                {tab === 'signup' && (
                  <div className="auth-field">
                    <label className="auth-label">Confirm password</label>
                    <div className="auth-input-wrap">
                      <input
                        className="auth-input"
                        type={showConfirm ? 'text' : 'password'}
                        placeholder="Repeat password"
                        value={form.confirm}
                        onChange={set('confirm')}
                        autoComplete="new-password"
                      />
                      <span className="auth-input-wrap__icon">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                          <polyline points="20 6 9 17 4 12"/>
                        </svg>
                      </span>
                      <button type="button" className="auth-input-wrap__toggle" onClick={() => setShowConfirm(v => !v)}>
                        <EyeIcon open={showConfirm} />
                      </button>
                    </div>
                  </div>
                )}

                {/* remember / forgot (login only) */}
                {tab === 'login' && (
                  <div className="auth-row">
                    <label className="auth-checkbox-wrap">
                      <input
                        type="checkbox"
                        className="auth-checkbox"
                        checked={form.remember}
                        onChange={set('remember')}
                      />
                      Remember me
                    </label>
                    <span className="auth-forgot">Forgot password?</span>
                  </div>
                )}

                <button type="submit" className="auth-submit" disabled={loading}>
                  {loading ? (
                    <>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"
                        style={{ animation: 'spin 0.8s linear infinite' }}>
                        <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
                      </svg>
                      {tab === 'login' ? 'Signing in…' : 'Creating account…'}
                    </>
                  ) : (
                    <>
                      {tab === 'login' ? 'Sign in to DataSense' : 'Create my account'}
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                        <path d="M5 12h14M12 5l7 7-7 7"/>
                      </svg>
                    </>
                  )}
                </button>

                {tab === 'signup' && (
                  <p className="auth-terms">
                    By creating an account you agree to our{' '}
                    <a href="#">Terms of Service</a> and <a href="#">Privacy Policy</a>.
                  </p>
                )}
              </form>
            </>
          )}
        </div>
      </div>

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
}
