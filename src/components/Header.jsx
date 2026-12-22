import React, { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './Header.css';

/**
 * Header Component
 *
 * Responsibilities:
 * - Brand logo (GN monogram + elegant typography wordmark) linking to top of page
 * - Primary navigation anchors (Home, About dropdown, Brands, Products, Clothing)
 * - Accessible About dropdown:
 *     - Exactly 2 options: "About GlowNest" & "How GlowNest Works"
 *     - Keyboard navigation (Escape, Arrow Up/Down, Enter/Space)
 *     - Click outside dismiss
 *     - Activates corresponding slide in About section and scrolls smoothly
 * - Dynamic Authentication actions:
 *     - Unauthenticated: Log in (/login), Get Started (/signup)
 *     - Authenticated: Dashboard (/dashboard), user account pill, Logout
 * - Mobile responsive drawer preserving navigation hierarchy & About submenu
 */
export default function Header({ onSelectAboutSlide }) {
  const [isAboutOpen, setIsAboutOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isMobileAboutExpanded, setIsMobileAboutExpanded] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const aboutButtonRef = useRef(null);
  const dropdownRef = useRef(null);
  const mobileMenuRef = useRef(null);

  const navigate = useNavigate();
  const location = useLocation();
  const { user, isAuthenticated, logout } = useAuth();

  // Close desktop dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target) &&
        aboutButtonRef.current &&
        !aboutButtonRef.current.contains(event.target)
      ) {
        setIsAboutOpen(false);
      }
    }

    if (isAboutOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('touchstart', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, [isAboutOpen]);

  // Handle keyboard events on the desktop dropdown
  const handleDropdownKeyDown = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      setIsAboutOpen(false);
      aboutButtonRef.current?.focus();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      const firstLink = dropdownRef.current?.querySelector('button, a');
      firstLink?.focus();
    }
  };

  // Close mobile drawer on Escape
  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === 'Escape' && isMobileMenuOpen) {
        setIsMobileMenuOpen(false);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isMobileMenuOpen]);

  // Smooth scroll helper (navigates to landing page first if currently on another route)
  const scrollToSection = (id) => {
    setIsMobileMenuOpen(false);
    if (location.pathname !== '/') {
      navigate('/', { state: { scrollTo: id } });
      return;
    }
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  // About dropdown action handler: activates slide and scrolls to #about
  const handleSelectAboutSlide = (slideIndex) => {
    setIsAboutOpen(false);
    setIsMobileMenuOpen(false);
    if (location.pathname !== '/') {
      navigate('/', { state: { scrollTo: 'about', aboutSlide: slideIndex } });
      return;
    }
    if (onSelectAboutSlide) {
      onSelectAboutSlide(slideIndex);
    }
    scrollToSection('about');
  };

  const handleLoginClick = (e) => {
    e.preventDefault();
    setIsMobileMenuOpen(false);
    navigate(isAuthenticated ? '/dashboard' : '/login');
  };

  const handleGetStartedClick = (e) => {
    e.preventDefault();
    setIsMobileMenuOpen(false);
    navigate(isAuthenticated ? '/dashboard' : '/signup');
  };

  const handleDashboardClick = (e) => {
    e.preventDefault();
    setIsMobileMenuOpen(false);
    navigate('/dashboard');
  };

  const handleLogoutClick = async (e) => {
    e.preventDefault();
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    setIsMobileMenuOpen(false);
    try {
      await logout();
      navigate('/login', { replace: true });
    } finally {
      setIsLoggingOut(false);
    }
  };

  const userInitial = user?.email ? user.email.charAt(0).toUpperCase() : 'G';

  return (
    <header className="site-header" role="banner">
      <div className="container header-container">
        {/* Brand Logo & Wordmark */}
        <a
          href="/"
          className="brand-logo-link"
          aria-label="GlowNest homepage"
          onClick={(e) => {
            e.preventDefault();
            setIsMobileMenuOpen(false);
            if (location.pathname !== '/') {
              navigate('/');
            } else {
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }
          }}
        >
          <img
            src="/assets/glownest-logo.png"
            alt=""
            className="brand-logo-img"
            width="40"
            height="40"
            aria-hidden="true"
          />
          <span className="brand-wordmark">GlowNest</span>
        </a>

        {/* Desktop Navigation Links */}
        <nav className="desktop-nav" aria-label="Main Navigation">
          <ul className="nav-list" role="menubar">
            <li role="none">
              <a
                href="#hero"
                className="nav-link"
                role="menuitem"
                onClick={(e) => {
                  e.preventDefault();
                  scrollToSection('hero');
                }}
              >
                Home
              </a>
            </li>

            {/* About Navigation with Dropdown */}
            <li className="nav-item-dropdown" role="none">
              <button
                type="button"
                ref={aboutButtonRef}
                className={`nav-link nav-dropdown-trigger ${isAboutOpen ? 'is-active' : ''}`}
                aria-haspopup="true"
                aria-expanded={isAboutOpen}
                aria-controls="about-dropdown-menu"
                onClick={() => setIsAboutOpen((prev) => !prev)}
                onKeyDown={handleDropdownKeyDown}
              >
                <span>About</span>
                <svg
                  className={`chevron-icon ${isAboutOpen ? 'is-rotated' : ''}`}
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <polyline points="6 9 12 15 18 9" />
                </svg>
              </button>

              {isAboutOpen && (
                <div
                  id="about-dropdown-menu"
                  ref={dropdownRef}
                  className="dropdown-menu"
                  role="menu"
                  aria-label="About Submenu"
                >
                  <button
                    type="button"
                    role="menuitem"
                    className="dropdown-item"
                    onClick={() => handleSelectAboutSlide(0)}
                  >
                    <span className="dropdown-item-title">About GlowNest</span>
                    <span className="dropdown-item-desc">Our mission & unified care approach</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    className="dropdown-item"
                    onClick={() => handleSelectAboutSlide(1)}
                  >
                    <span className="dropdown-item-title">How GlowNest Works</span>
                    <span className="dropdown-item-desc">Three planned steps to personalized care</span>
                  </button>
                </div>
              )}
            </li>

            <li role="none">
              <a
                href="#brands"
                className="nav-link"
                role="menuitem"
                onClick={(e) => {
                  e.preventDefault();
                  scrollToSection('brands');
                }}
              >
                Brands
              </a>
            </li>

            <li role="none">
              <a
                href="#products"
                className="nav-link"
                role="menuitem"
                onClick={(e) => {
                  e.preventDefault();
                  scrollToSection('products');
                }}
              >
                Products
              </a>
            </li>

            <li role="none">
              <a
                href="#clothing"
                className="nav-link"
                role="menuitem"
                onClick={(e) => {
                  e.preventDefault();
                  scrollToSection('clothing');
                }}
              >
                Clothing
              </a>
            </li>
          </ul>
        </nav>

        {/* Right-Side Actions (Desktop) */}
        {isAuthenticated ? (
          <div className="header-account-controls">
            <div className="header-user-pill" title={user?.email}>
              <span className="header-user-avatar" aria-hidden="true">
                {userInitial}
              </span>
              <span className="header-user-email">{user?.email}</span>
            </div>
            <button
              type="button"
              className="btn btn-secondary header-btn-login"
              onClick={handleDashboardClick}
            >
              Dashboard
            </button>
            <button
              type="button"
              className="btn btn-primary header-btn-get-started"
              onClick={handleLogoutClick}
              disabled={isLoggingOut}
            >
              {isLoggingOut ? 'Logging out...' : 'Logout'}
            </button>
          </div>
        ) : (
          <div className="header-actions-desktop">
            <button
              type="button"
              className="btn btn-secondary header-btn-login"
              onClick={handleLoginClick}
            >
              Log in
            </button>
            <button
              type="button"
              className="btn btn-primary header-btn-get-started"
              onClick={handleGetStartedClick}
            >
              Get Started
            </button>
          </div>
        )}

        {/* Mobile Menu Toggle Button */}
        <button
          type="button"
          className="mobile-menu-toggle"
          aria-label={isMobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={isMobileMenuOpen}
          aria-controls="mobile-navigation-drawer"
          onClick={() => setIsMobileMenuOpen((prev) => !prev)}
        >
          {isMobileMenuOpen ? (
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          ) : (
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="4" y1="12" x2="20" y2="12" />
              <line x1="4" y1="6" x2="20" y2="6" />
              <line x1="4" y1="18" x2="20" y2="18" />
            </svg>
          )}
        </button>
      </div>

      {/* Mobile Navigation Drawer */}
      {isMobileMenuOpen && (
        <div
          id="mobile-navigation-drawer"
          ref={mobileMenuRef}
          className="mobile-menu-drawer"
          role="dialog"
          aria-label="Mobile Navigation"
        >
          <nav className="mobile-nav" aria-label="Mobile Main Navigation">
            <ul className="mobile-nav-list">
              <li>
                <button
                  type="button"
                  className="mobile-nav-link"
                  onClick={() => scrollToSection('hero')}
                >
                  Home
                </button>
              </li>

              {/* Mobile About with Expandable Submenu */}
              <li className="mobile-nav-group">
                <button
                  type="button"
                  className="mobile-nav-link mobile-dropdown-trigger"
                  aria-expanded={isMobileAboutExpanded}
                  onClick={() => setIsMobileAboutExpanded((prev) => !prev)}
                >
                  <span>About</span>
                  <svg
                    className={`chevron-icon ${isMobileAboutExpanded ? 'is-rotated' : ''}`}
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <polyline points="6 9 12 15 18 9" />
                  </svg>
                </button>

                {isMobileAboutExpanded && (
                  <div className="mobile-submenu">
                    <button
                      type="button"
                      className="mobile-submenu-item"
                      onClick={() => handleSelectAboutSlide(0)}
                    >
                      About GlowNest
                    </button>
                    <button
                      type="button"
                      className="mobile-submenu-item"
                      onClick={() => handleSelectAboutSlide(1)}
                    >
                      How GlowNest Works
                    </button>
                  </div>
                )}
              </li>

              <li>
                <button
                  type="button"
                  className="mobile-nav-link"
                  onClick={() => scrollToSection('brands')}
                >
                  Brands
                </button>
              </li>

              <li>
                <button
                  type="button"
                  className="mobile-nav-link"
                  onClick={() => scrollToSection('products')}
                >
                  Products
                </button>
              </li>

              <li>
                <button
                  type="button"
                  className="mobile-nav-link"
                  onClick={() => scrollToSection('clothing')}
                >
                  Clothing
                </button>
              </li>
            </ul>

            {/* Mobile Auth Actions */}
            {isAuthenticated ? (
              <div className="mobile-actions">
                <div className="mobile-user-summary">
                  <span className="header-user-avatar" aria-hidden="true">
                    {userInitial}
                  </span>
                  <span className="header-user-email">{user?.email}</span>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary mobile-btn-login"
                  onClick={handleDashboardClick}
                >
                  Dashboard
                </button>
                <button
                  type="button"
                  className="btn btn-primary mobile-btn-get-started"
                  onClick={handleLogoutClick}
                  disabled={isLoggingOut}
                >
                  {isLoggingOut ? 'Logging out...' : 'Logout'}
                </button>
              </div>
            ) : (
              <div className="mobile-actions">
                <button
                  type="button"
                  className="btn btn-secondary mobile-btn-login"
                  onClick={handleLoginClick}
                >
                  Log in
                </button>
                <button
                  type="button"
                  className="btn btn-primary mobile-btn-get-started"
                  onClick={handleGetStartedClick}
                >
                  Get Started
                </button>
              </div>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
