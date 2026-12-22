import React from 'react';
import UserHeader from './UserHeader';
import '../../styles/UserHome.css';

const CURRENT_YEAR = new Date().getFullYear();

export default function UserLayout({ children, profileCompleted = false }) {
  return (
    <div className="app-root user-app-root">
      <div className="page-edge-shading" aria-hidden="true" />
      <UserHeader profileCompleted={profileCompleted} />
      <main className="user-main" id="main-content">
        {children}
      </main>
      <footer className="minimal-footer" role="contentinfo">
        <div className="container footer-container">
          <p className="footer-note">
            &copy; {CURRENT_YEAR} GlowNest &mdash; Personalized Care &amp; Style Companion.
          </p>
        </div>
      </footer>
    </div>
  );
}
