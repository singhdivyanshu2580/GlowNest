import React from 'react';
import { Link } from 'react-router-dom';

export default function ProfileCompletion({
  completionPercentage = 0,
  answeredCount = 0,
  totalApplicable = 0,
  profileCompleted = false,
}) {
  const safePercent = Math.max(0, Math.min(100, Number(completionPercentage) || 0));

  return (
    <section className="user-completion-card" aria-labelledby="profile-completion-heading">
      <div className="user-completion-top">
        <div>
          <span className="user-section-kicker">Personal Care Profile</span>
          <h2 id="profile-completion-heading" className="user-completion-title">
            {profileCompleted
              ? 'Your Care Profile is Complete'
              : 'Complete Your Personal Care Profile'}
          </h2>
          <p className="user-completion-desc">
            {profileCompleted
              ? 'Your saved preferences are ready to filter products across Face Care, Hair Care, and Body Care.'
              : 'Complete your profile to discover products that match your skin type, hair type, concerns and budget.'}
          </p>
        </div>

        <div className="user-completion-stat">
          <span className="user-completion-percent">{safePercent}%</span>
          <span className="user-completion-ratio">
            {answeredCount} of {totalApplicable} completed
          </span>
        </div>
      </div>

      <div
        className="user-progress-track"
        role="progressbar"
        aria-valuenow={safePercent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Profile completion progress"
      >
        <div className="user-progress-fill" style={{ width: `${safePercent}%` }} />
      </div>

      <div className="user-completion-footer">
        <Link to="/dashboard/profile/edit" className="btn btn-primary">
          {profileCompleted ? 'Edit Profile' : 'Complete Profile'}
        </Link>
        <Link to="/dashboard/profile" className="btn btn-secondary">
          View My Profile
        </Link>
      </div>
    </section>
  );
}
