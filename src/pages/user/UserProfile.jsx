import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import UserLayout from '../../components/user/UserLayout';
import { fetchUserProfile } from '../../services/profileService';
import '../../styles/UserProfile.css';

export default function UserProfile() {
  const location = useLocation();
  const [profile, setProfile] = useState(null);
  const [email, setEmail] = useState('');
  const [accountCreatedAt, setAccountCreatedAt] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    fetchUserProfile(controller.signal)
      .then((res) => {
        if (!active) return;
        setProfile(res.profile || null);
        setEmail(res.email || '');
        setAccountCreatedAt(res.accountCreatedAt || '');
      })
      .catch((err) => {
        if (!active || err?.name === 'AbortError') return;
        setError(err?.message || 'Unable to load your profile.');
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get('section') === 'account') {
      const el = document.getElementById('account-details-card');
      el?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [location.search, isLoading]);

  const completed = Boolean(profile?.profileCompleted);
  const formattedCreated = accountCreatedAt
    ? new Date(accountCreatedAt).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : 'Active';

  return (
    <UserLayout profileCompleted={completed}>
      <div className="container profile-container">
        <div className="profile-page-header">
          <div>
            <h1 className="profile-page-title">My Profile</h1>
            <p className="profile-page-subtitle">
              Manage your personal care profile, preferences, and GlowNest account details.
            </p>
          </div>

          <Link to="/dashboard/profile/edit" className="btn btn-primary">
            {completed ? 'Edit Profile' : 'Complete Profile'}
          </Link>
        </div>

        {error && (
          <div className="auth-alert auth-alert-error" role="alert">
            <span>{error}</span>
          </div>
        )}

        {isLoading ? (
          <div className="user-loading-box" role="status">
            <div className="catalogue-spinner" aria-hidden="true" />
            <p>Loading your profile...</p>
          </div>
        ) : (
          <>
            <div className="user-completion-card">
              <div className="user-completion-top">
                <div>
                  <span className="user-section-kicker">Completion Status</span>
                  <h2 className="user-completion-title">
                    {profile?.completionPercentage ?? 0}% Completed
                  </h2>
                  <p className="user-completion-desc">
                    {profile?.answeredCount ?? 0} of {profile?.totalApplicable ?? 7} applicable profile sections filled.
                  </p>
                </div>
                <Link to="/dashboard/profile/edit" className="btn btn-secondary">
                  {completed ? 'Update Answers' : 'Continue Questionnaire'}
                </Link>
              </div>
              <div className="user-progress-track">
                <div
                  className="user-progress-fill"
                  style={{ width: `${profile?.completionPercentage ?? 0}%` }}
                />
              </div>
            </div>

            <div className="profile-summary-grid">
              <section className="profile-summary-card" id="account-details-card">
                <div className="profile-summary-card-head">
                  <h2 className="profile-summary-card-title">My Account &amp; Basic Details</h2>
                </div>
                <div className="profile-kv-list">
                  <div className="profile-kv-row">
                    <span className="profile-kv-label">Registered Email</span>
                    <span className="profile-kv-value">{email}</span>
                  </div>
                  <div className="profile-kv-row">
                    <span className="profile-kv-label">Account Created</span>
                    <span className="profile-kv-value">{formattedCreated}</span>
                  </div>
                  <div className="profile-kv-row">
                    <span className="profile-kv-label">Full Name</span>
                    <span className="profile-kv-value">{profile?.fullName || 'Not provided'}</span>
                  </div>
                  <div className="profile-kv-row">
                    <span className="profile-kv-label">Age &amp; Gender</span>
                    <span className="profile-kv-value">
                      {profile?.age || '—'} / {profile?.gender || 'Not specified'}
                    </span>
                  </div>
                </div>
              </section>

              <section className="profile-summary-card">
                <div className="profile-summary-card-head">
                  <h2 className="profile-summary-card-title">Shopping &amp; Budget Preferences</h2>
                </div>
                <div className="profile-kv-list">
                  <div className="profile-kv-row">
                    <span className="profile-kv-label">Focus Categories</span>
                    <span className="profile-kv-value">
                      {profile?.preferredCategories?.length
                        ? profile.preferredCategories.join(', ')
                        : 'Not selected'}
                    </span>
                  </div>
                  <div className="profile-kv-row">
                    <span className="profile-kv-label">Budget Per Product</span>
                    <span className="profile-kv-value">
                      {profile?.budgetPreset === 'no_restriction'
                        ? 'No restriction'
                        : profile?.minBudget !== null || profile?.maxBudget !== null
                        ? `₹${profile?.minBudget ?? 0} – ${
                            profile?.maxBudget !== null ? `₹${profile.maxBudget}` : 'Above'
                          }`
                        : 'Not specified'}
                    </span>
                  </div>
                  <div className="profile-kv-row">
                    <span className="profile-kv-label">Preferred Brands</span>
                    <span className="profile-kv-value">
                      {profile?.preferredBrands?.length
                        ? profile.preferredBrands.join(', ')
                        : 'No preference'}
                    </span>
                  </div>
                  <div className="profile-kv-row">
                    <span className="profile-kv-label">Product Gender Preference</span>
                    <span className="profile-kv-value">
                      {profile?.productGenderPreference || 'No preference'}
                    </span>
                  </div>
                </div>
              </section>

              <section className="profile-summary-card is-wide">
                <div className="profile-summary-card-head">
                  <h2 className="profile-summary-card-title">Category Care Details</h2>
                  <Link to="/dashboard/profile/edit" className="q-review-edit-btn">
                    Edit
                  </Link>
                </div>
                <div className="profile-kv-list">
                  <div className="profile-kv-row">
                    <span className="profile-kv-label">Face Care</span>
                    <span className="profile-kv-value">
                      Skin Type: {profile?.faceSkinType || 'Not set'} &middot; Concerns:{' '}
                      {profile?.faceConcerns?.join(', ') || 'None'} &middot; Products:{' '}
                      {profile?.preferredFaceProducts?.join(', ') || 'None'}
                    </span>
                  </div>
                  <div className="profile-kv-row">
                    <span className="profile-kv-label">Hair Care</span>
                    <span className="profile-kv-value">
                      Hair: {profile?.hairType || 'Not set'} &middot; Scalp:{' '}
                      {profile?.scalpType || 'Not set'} &middot; Concerns:{' '}
                      {profile?.hairConcerns?.join(', ') || 'None'} &middot; Products:{' '}
                      {profile?.preferredHairProducts?.join(', ') || 'None'}
                    </span>
                  </div>
                  <div className="profile-kv-row">
                    <span className="profile-kv-label">Body Care</span>
                    <span className="profile-kv-value">
                      Body Skin: {profile?.bodySkinType || 'Not set'} &middot; Concerns:{' '}
                      {profile?.bodyConcerns?.join(', ') || 'None'} &middot; Products:{' '}
                      {profile?.preferredBodyProducts?.join(', ') || 'None'}
                    </span>
                  </div>
                </div>
              </section>
            </div>
          </>
        )}
      </div>
    </UserLayout>
  );
}
