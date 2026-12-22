import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Header from '../components/Header';
import { useAuth } from '../context/AuthContext';
import '../styles/auth.css';

export default function Dashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState('');

  const handleLogout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    setLogoutError('');
    try {
      await logout();
      navigate('/login', { replace: true });
    } catch {
      setLogoutError('Unable to complete logout right now. Please try again.');
      setIsLoggingOut(false);
    }
  };

  const formattedDate = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : 'Active member';

  return (
    <div className="app-root">
      <div className="page-edge-shading" aria-hidden="true" />

      <Header />

      <main className="dashboard-main" id="main-content">
        <div className="container">
          <section className="dashboard-card" aria-labelledby="dashboard-welcome-heading">
            <span className="dashboard-badge">Authenticated Member Space</span>

            <h1 id="dashboard-welcome-heading" className="dashboard-title">
              Welcome to GlowNest
            </h1>
            <p className="dashboard-subtitle">
              Your account is signed in and ready for your personalized care journey.
            </p>

            {logoutError && (
              <div className="auth-alert auth-alert-error" role="alert">
                <span>{logoutError}</span>
              </div>
            )}

            <div className="dashboard-info-grid">
              <div className="dashboard-info-item">
                <span className="dashboard-info-label">Registered Email</span>
                <span className="dashboard-info-value">{user?.email}</span>
              </div>
              <div className="dashboard-info-item">
                <span className="dashboard-info-label">Account Created</span>
                <span className="dashboard-info-value">{formattedDate}</span>
              </div>
            </div>

            <div className="dashboard-upcoming-notice">
              <h2 className="dashboard-upcoming-title">Personalized Recommendations Coming Soon</h2>
              <p className="dashboard-upcoming-text">
                Your tailored skin care, hair care, and body care product recommendations and routines will be available here in an upcoming module.
              </p>
            </div>

            <div className="dashboard-actions">
              <Link to="/" className="btn btn-secondary">
                Back to Home
              </Link>
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleLogout}
                disabled={isLoggingOut}
              >
                {isLoggingOut ? 'Logging Out...' : 'Logout'}
              </button>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
