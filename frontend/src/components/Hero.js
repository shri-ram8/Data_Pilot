import React, { useEffect, useRef } from 'react';
import './Hero.css';

const ROTATING = ['revenue', 'customers', 'products', 'regions', 'performance'];

const FEATURES = [
  {
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
      </svg>
    ),
    title: 'Ask in plain language',
    desc: ' no formulas. Just type your question and get a clear, verified answer instantly.',
  },
  {
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/>
      </svg>
    ),
    title: 'Upload any data source',
    desc: 'Drag in PDFs, images, CSVs or spreadsheets — the system reads and analyses all of them.',
  },
  {
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>
      </svg>
    ),
    title: 'Instant visual insights',
    desc: 'Charts, breakdowns and trend summaries generated automatically alongside every answer.',
  },
  {
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>
      </svg>
    ),
    title: 'Privacy by design',
    desc: 'Sensitive data never leaves your session. All queries are processed with zero data retention.',
  },
];

const HOW = [
  { step: '01', label: 'Upload your data', detail: 'PDF, CSV, image or spreadsheet — any format works.' },
  { step: '02', label: 'Ask your question', detail: 'Type naturally. Understand changes, compare, or summarise.' },
  { step: '03', label: 'Get clear answers', detail: 'Verified insights with sources, charts and plain explanations.' },
];

const MODES = [
  { label: 'Understand', color: 'var(--c-indigo)', eg: 'Why did revenue drop last month?' },
  { label: 'Compare', color: '#0ea5e9', eg: 'This week vs last week — North vs South' },
  { label: 'Breakdown', color: 'var(--c-amber)', eg: 'What makes up total costs?' },
  { label: 'Summarise', color: 'var(--c-emerald)', eg: 'Give me a weekly overview of key metrics' },
];

export default function Hero({ onLaunch }) {
  const wordRef = useRef(null);
  const idx = useRef(0);

  useEffect(() => {
    const el = wordRef.current;
    if (!el) return;
    const tick = () => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(-10px)';
      setTimeout(() => {
        idx.current = (idx.current + 1) % ROTATING.length;
        el.textContent = ROTATING[idx.current];
        el.style.opacity = '1';
        el.style.transform = 'translateY(0)';
      }, 350);
    };
    const t = setInterval(tick, 2600);
    return () => clearInterval(t);
  }, []);

  return (
    <main className="hero-page">
      {/* Geometric accents instead of blurry orbs */}
      <div className="hero-page__geo hero-page__geo--a" />
      <div className="hero-page__geo hero-page__geo--b" />

      {/* ── HERO ── */}
      <section className="hero-section container">
        <div className="tag">Self-Service Intelligence</div>

        <h1 className="hero-section__h1">
          Understand your
          <br />
          <span ref={wordRef} className="hero-section__word">
            {ROTATING[0]}
          </span>
          <br />
          data — instantly.
        </h1>

        <p className="hero-section__sub">
          Upload any dataset, ask in plain English, and receive verified insights
          with charts and source attribution — no data expertise required.
        </p>

        <div className="hero-section__actions">
          <button className="btn-primary" onClick={onLaunch}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <circle cx="12" cy="12" r="10"/><polygon points="10 8 16 12 10 16 10 8"/>
            </svg>
            Start analysing
          </button>
          <a href="#how" className="btn-ghost">See how it works</a>
        </div>

        <div className="hero-section__pills">
          {['No SQL required', 'PDF · CSV · Image · Excel', 'Instant charts', 'Privacy-safe'].map(p => (
            <span key={p} className="hero-section__pill">{p}</span>
          ))}
        </div>
      </section>

      {/* ── FEATURES ── */}
      <section id="features" className="features-section">
        <div className="container">
          <div className="section-hdr">
            <div className="tag">Features</div>
            <h2>Everything you need to talk to your data.</h2>
          </div>
          <div className="features-grid">
            {FEATURES.map(({ icon, title, desc }) => (
              <div key={title} className="feature-card">
                <div className="feature-card__icon">{icon}</div>
                <h3 className="feature-card__title">{title}</h3>
                <p className="feature-card__desc">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── HOW IT WORKS ── */}
      <section id="how" className="how-section">
        <div className="container">
          <div className="section-hdr">
            <div className="tag">How it works</div>
            <h2>Three steps from question to insight.</h2>
          </div>
          <div className="how-steps">
            {HOW.map(({ step, label, detail }, i) => (
              <React.Fragment key={step}>
                <div className="how-step">
                  <div className="how-step__num">{step}</div>
                  <h3 className="how-step__label">{label}</h3>
                  <p className="how-step__detail">{detail}</p>
                </div>
                {i < HOW.length - 1 && <div className="how-arrow">→</div>}
              </React.Fragment>
            ))}
          </div>
        </div>
      </section>

      {/* ── QUERY MODES ── */}
      <section id="modes" className="modes-section">
        <div className="container">
          <div className="section-hdr">
            <div className="tag">Query modes</div>
            <h2>Four ways to ask. One intelligent system.</h2>
          </div>
          <div className="modes-grid">
            {MODES.map(({ label, color, eg }) => (
              <div key={label} className="mode-card" style={{ '--mc': color }}>
                <div className="mode-card__label">{label}</div>
                <p className="mode-card__eg">"{eg}"</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA BAND ── */}
      <section className="cta-band">
        <div className="container cta-band__inner">
          <div>
            <h2 className="cta-band__h">Ready to talk to your data?</h2>
            <p className="cta-band__sub">Upload your first file and ask anything — it takes under a minute.</p>
          </div>
          <button className="btn-primary" onClick={onLaunch}>
            Open DataSense
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M5 12h14M12 5l7 7-7 7"/>
            </svg>
          </button>
        </div>
      </section>

      <footer className="site-footer container">
        <span>© 2026 DataSense · Self-Service Intelligence</span>
        <span>Privacy-safe · Zero data retention</span>
      </footer>
    </main>
  );
}
