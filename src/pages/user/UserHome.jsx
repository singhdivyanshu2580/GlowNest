import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import AuthenticatedProductCard from '../../components/products/AuthenticatedProductCard';
import CategoryCards from '../../components/user/CategoryCards';
import ProfileCompletion from '../../components/user/ProfileCompletion';
import UserLayout from '../../components/user/UserLayout';
import WelcomeBanner from '../../components/user/WelcomeBanner';
import {
  fetchAuthenticatedCategories,
  fetchAuthenticatedProducts,
  fetchProfileMatchedProducts,
} from '../../services/productService';
import { fetchUserProfile } from '../../services/profileService';
import '../../styles/UserHome.css';

export default function UserHome() {
  const [profile, setProfile] = useState(null);
  const [categories, setCategories] = useState([]);
  const [matchedProducts, setMatchedProducts] = useState([]);
  const [allPreviewProducts, setAllPreviewProducts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function loadDashboard() {
      try {
        const [profileRes, catRes, matchedRes, allRes] = await Promise.all([
          fetchUserProfile(controller.signal),
          fetchAuthenticatedCategories(controller.signal),
          fetchProfileMatchedProducts(8, controller.signal),
          fetchAuthenticatedProducts({ limit: 8, page: 1 }, controller.signal),
        ]);

        if (!active) return;
        setProfile(profileRes.profile || null);
        setCategories(catRes.categories || []);
        setMatchedProducts(matchedRes.products || []);
        setAllPreviewProducts(allRes.products || []);
        setError('');
      } catch (err) {
        if (!active || err?.name === 'AbortError') return;
        setError(err?.message || 'Unable to load your dashboard right now.');
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    loadDashboard();
    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  const profileCompleted = Boolean(profile?.profileCompleted);

  return (
    <UserLayout profileCompleted={profileCompleted}>
      <div className="container user-home-container">
        {error && (
          <div className="auth-alert auth-alert-error" role="alert">
            <span>{error}</span>
          </div>
        )}

        {/* A. Personalized Welcome Banner */}
        <WelcomeBanner
          fullName={profile?.fullName}
          profileCompleted={profileCompleted}
        />

        {/* B. Dynamic Profile Completion Section */}
        <ProfileCompletion
          completionPercentage={profile?.completionPercentage ?? 0}
          answeredCount={profile?.answeredCount ?? 0}
          totalApplicable={profile?.totalApplicable ?? 7}
          profileCompleted={profileCompleted}
        />

        {/* C. Explore Product Categories (Live DB Counts) */}
        <CategoryCards categories={categories} isLoading={isLoading} />

        {/* D. Products Based on Your Preferences */}
        <section className="user-section" aria-labelledby="matched-products-heading">
          <div className="user-section-header">
            <div>
              <span className="user-section-kicker">Profile-Matched Selection</span>
              <h2 id="matched-products-heading" className="user-section-title">
                Products Based on Your Preferences
              </h2>
            </div>
            {profileCompleted && (
              <Link to="/dashboard/products" className="btn btn-secondary">
                Browse &amp; Filter All
              </Link>
            )}
          </div>

          {isLoading ? (
            <div className="user-loading-box" role="status">
              <div className="catalogue-spinner" aria-hidden="true" />
              <p>Loading your personalized matches...</p>
            </div>
          ) : !profileCompleted ? (
            <div className="user-incomplete-match-banner">
              <div>
                <h3 className="user-incomplete-title">
                  Tell us about your skin, hair, and body care preferences
                </h3>
                <p className="user-incomplete-text">
                  Complete your profile questionnaire so we can display products matching your preferred categories, concerns, suitable types, brands, and budget.
                </p>
              </div>
              <Link to="/dashboard/profile/edit" className="btn btn-primary">
                Complete Profile
              </Link>
            </div>
          ) : matchedProducts.length === 0 ? (
            <div className="user-empty-box">
              <p>
                No exact matches were found for all combined filters. Try widening your budget or editing your brand preferences.
              </p>
              <Link to="/dashboard/profile/edit" className="btn btn-secondary">
                Update Preferences
              </Link>
            </div>
          ) : (
            <>
              <p className="user-match-basis-note">
                Matched from MySQL using your saved category, suitable type, concern, brand, and budget preferences.
              </p>
              <div className="auth-products-grid">
                {matchedProducts.map((product) => (
                  <AuthenticatedProductCard key={product.productId} product={product} />
                ))}
              </div>
            </>
          )}
        </section>

        {/* E. Explore All Products */}
        <section className="user-section" aria-labelledby="explore-all-heading">
          <div className="user-section-header">
            <div>
              <span className="user-section-kicker">Complete Catalogue</span>
              <h2 id="explore-all-heading" className="user-section-title">
                Explore All Products
              </h2>
            </div>
            <Link to="/dashboard/products" className="btn btn-primary">
              View All Products
            </Link>
          </div>

          {isLoading ? (
            <div className="user-loading-box" role="status">
              <div className="catalogue-spinner" aria-hidden="true" />
              <p>Loading product preview...</p>
            </div>
          ) : (
            <div className="auth-products-grid">
              {allPreviewProducts.map((product) => (
                <AuthenticatedProductCard key={product.productId} product={product} />
              ))}
            </div>
          )}
        </section>
      </div>
    </UserLayout>
  );
}
