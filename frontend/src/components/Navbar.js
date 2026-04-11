import React, { useEffect, useState } from 'react';
import './Navbar.css';

export default function Navbar({ onLaunch, onHome, page }) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const h = () => setScrolled(window.scrollY > 30);
    window.addEventListener('scroll', h);
    return () => window.removeEventListener('scroll', h);
  }, []);

  return (
    <nav className={`nav ${scrolled ? 'nav--scrolled' : ''}`}>
      <div className="nav__inner container">
        <button className="nav__brand" onClick={onHome}>
          <span className="nav__brand-icon">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
              <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </span>
          <span className="nav__brand-name">DataSense</span>
        </button>

        {page === 'home' && (
          <div className="nav__links">
            <a href="#features">Features</a>
            <a href="#how">How it works</a>
            <a href="#modes">Query modes</a>
          </div>
        )}

        <div className="nav__right">
          {page === 'home' ? (
            <button className="nav__cta" onClick={onLaunch}>
              Open App
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M5 12h14M12 5l7 7-7 7"/>
              </svg>
            </button>
          ) : (
            <button className="nav__back" onClick={onHome}>
              ← Back to Home
            </button>
          )}
        </div>
      </div>
    </nav>
  );
}
