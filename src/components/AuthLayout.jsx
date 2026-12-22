import React from 'react';
import { Link } from 'react-router-dom';
import '../styles/auth.css';

export default function AuthLayout({ heading, subtitle, children }) {
  return (
    <div className="auth-page">
      <div className="page-edge-shading" aria-hidden="true" />

      {/* Left Section (50%): Personal Care Illustration */}
      <aside className="auth-visual-panel" aria-label="GlowNest personal care overview">
        <div className="auth-visual-inner">
          <div className="auth-illustration-wrap">
            <img
              src="/assets/auth/personal-care-illustration.jpg"
              alt="Illustration of people performing skin care, hair care, and body care routines surrounded by botanical ingredients and care products"
              className="auth-illustration-img"
              width="470"
              height="470"
              loading="eager"
            />
          </div>
          <div className="auth-visual-caption">
            <h2 className="auth-visual-title">Thoughtful Care, Tailored to You</h2>
            <p className="auth-visual-text">
              Build consistent skin, hair, and body care routines backed by clean ingredient guidance.
            </p>
          </div>
        </div>
      </aside>

      {/* Right Section (50%): Authentication Form */}
      <main className="auth-form-panel">
        <div className="auth-form-card">
          <Link to="/" className="auth-brand-link" aria-label="Back to GlowNest homepage">
            <img
              src="/assets/glownest-logo.png"
              alt=""
              className="auth-brand-logo"
              width="38"
              height="38"
              aria-hidden="true"
            />
            <span className="auth-brand-name">GlowNest</span>
          </Link>

          <header className="auth-header-group">
            <h1 className="auth-heading">{heading}</h1>
            <p className="auth-subtitle">{subtitle}</p>
          </header>

          {children}
        </div>
      </main>
    </div>
  );
}
