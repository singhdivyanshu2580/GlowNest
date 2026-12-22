import React from 'react';
import { Link } from 'react-router-dom';

export default function WelcomeBanner({ fullName, profileCompleted }) {
  const displayName = fullName && fullName.trim() ? fullName.trim() : '';
  const heading = displayName
    ? `Welcome to GlowNest, ${displayName}!`
    : 'Welcome to GlowNest!';

  return (
    <section className="user-welcome-banner" aria-labelledby="user-welcome-heading">
      <div className="user-welcome-content">
        <span className="user-welcome-eyebrow">Personalized Care Workspace</span>
        <h1 id="user-welcome-heading" className="user-welcome-title">
          {heading}
        </h1>
        <p className="user-welcome-subtitle">
          Discover products suited to your personal care needs.
        </p>
        <div className="user-welcome-actions">
          <Link to="/dashboard/products" className="btn btn-primary">
            Explore All Products
          </Link>
          <Link to="/dashboard/profile/edit" className="btn btn-secondary">
            {profileCompleted ? 'Edit Profile' : 'Complete Profile'}
          </Link>
        </div>
      </div>

      <div className="user-welcome-visual" aria-hidden="true">
        <img
          src="/assets/auth/personal-care-illustration.jpg"
          alt=""
          className="user-welcome-illustration"
          width="320"
          height="320"
        />
      </div>
    </section>
  );
}
