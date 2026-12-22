import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export default function UserHeader({ profileCompleted = false }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [prevLocationSearch, setPrevLocationSearch] = useState(location.search);
  const [searchQuery, setSearchQuery] = useState(() => {
    const params = new URLSearchParams(location.search);
    return params.get('search') || '';
  });
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const profileMenuRef = useRef(null);

  if (location.search !== prevLocationSearch) {
    setPrevLocationSearch(location.search);
    const params = new URLSearchParams(location.search);
    setSearchQuery(params.get('search') || '');
  }

  useEffect(() => {
    function handleOutsideClick(e) {
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target)) {
        setIsProfileMenuOpen(false);
      }
    }
    if (isProfileMenuOpen) {
      document.addEventListener('mousedown', handleOutsideClick);
    }
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [isProfileMenuOpen]);

  useEffect(() => {
    function handleEsc(e) {
      if (e.key === 'Escape') {
        setIsProfileMenuOpen(false);
        setIsMobileMenuOpen(false);
      }
    }
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setIsMobileMenuOpen(false);
    const trimmed = searchQuery.trim();
    const targetPath = location.pathname.startsWith('/dashboard/products/') &&
      !location.pathname.includes('/GN') &&
      ['/dashboard/products/face-care', '/dashboard/products/hair-care', '/dashboard/products/body-care'].includes(
        location.pathname
      )
      ? location.pathname
      : '/dashboard/products';

    const params = new URLSearchParams(location.pathname === targetPath ? location.search : '');
    if (trimmed) {
      params.set('search', trimmed);
    } else {
      params.delete('search');
    }
    const qs = params.toString();
    navigate(`${targetPath}${qs ? `?${qs}` : ''}`);
  };

  const handleLogout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    setIsProfileMenuOpen(false);
    setIsMobileMenuOpen(false);
    try {
      await logout();
      navigate('/login', { replace: true });
    } finally {
      setIsLoggingOut(false);
    }
  };

  const userInitial = user?.email ? user.email.charAt(0).toUpperCase() : 'G';
  const editProfileLabel = profileCompleted ? 'Edit Profile' : 'Complete Profile';

  return (
    <header className="user-header" role="banner">
      <div className="container user-header-inner">
        {/* GlowNest Brand Logo -> Authenticated Home */}
        <Link to="/dashboard" className="brand-logo-link" aria-label="GlowNest user home">
          <img
            src="/assets/glownest-logo.png"
            alt=""
            className="brand-logo-img"
            width="38"
            height="38"
            aria-hidden="true"
          />
          <span className="brand-wordmark">GlowNest</span>
        </Link>

        {/* Desktop Primary Navigation */}
        <nav className="user-desktop-nav" aria-label="Authenticated Navigation">
          <NavLink
            to="/dashboard"
            end
            className={({ isActive }) => `user-nav-link ${isActive ? 'is-active' : ''}`}
          >
            Home
          </NavLink>
          <NavLink
            to="/dashboard/products"
            end
            className={({ isActive }) => `user-nav-link ${isActive ? 'is-active' : ''}`}
          >
            All Products
          </NavLink>
          <NavLink
            to="/dashboard/products/face-care"
            className={({ isActive }) => `user-nav-link ${isActive ? 'is-active' : ''}`}
          >
            Face Care
          </NavLink>
          <NavLink
            to="/dashboard/products/hair-care"
            className={({ isActive }) => `user-nav-link ${isActive ? 'is-active' : ''}`}
          >
            Hair Care
          </NavLink>
          <NavLink
            to="/dashboard/products/body-care"
            className={({ isActive }) => `user-nav-link ${isActive ? 'is-active' : ''}`}
          >
            Body Care
          </NavLink>
        </nav>

        {/* Desktop Search + Profile Menu */}
        <div className="user-header-right">
          <form className="user-search-form" onSubmit={handleSearchSubmit} role="search">
            <label htmlFor="user-header-search" className="sr-only">
              Search products
            </label>
            <input
              id="user-header-search"
              type="search"
              className="user-search-input"
              placeholder="Search products, brands, concerns..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <button type="submit" className="user-search-btn" aria-label="Search products">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
            </button>
          </form>

          <div className="user-profile-menu-wrap" ref={profileMenuRef}>
            <button
              type="button"
              className="user-profile-trigger"
              onClick={() => setIsProfileMenuOpen((prev) => !prev)}
              aria-haspopup="menu"
              aria-expanded={isProfileMenuOpen}
              aria-label="Open profile menu"
            >
              <span className="user-avatar-circle" aria-hidden="true">
                {userInitial}
              </span>
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                aria-hidden="true"
              >
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </button>

            {isProfileMenuOpen && (
              <div className="user-profile-dropdown" role="menu" aria-label="User account menu">
                <div className="user-dropdown-email" title={user?.email}>
                  {user?.email}
                </div>
                <Link
                  to="/dashboard/profile"
                  className="user-dropdown-item"
                  role="menuitem"
                  onClick={() => setIsProfileMenuOpen(false)}
                >
                  My Profile
                </Link>
                <Link
                  to="/dashboard/profile/edit"
                  className="user-dropdown-item"
                  role="menuitem"
                  onClick={() => setIsProfileMenuOpen(false)}
                >
                  {editProfileLabel}
                </Link>
                <Link
                  to="/dashboard/profile?section=account"
                  className="user-dropdown-item"
                  role="menuitem"
                  onClick={() => setIsProfileMenuOpen(false)}
                >
                  My Account
                </Link>
                <div className="user-dropdown-divider" />
                <button
                  type="button"
                  className="user-dropdown-item user-dropdown-logout"
                  role="menuitem"
                  onClick={handleLogout}
                  disabled={isLoggingOut}
                >
                  {isLoggingOut ? 'Logging out...' : 'Logout'}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Mobile Hamburger */}
        <button
          type="button"
          className="user-mobile-toggle"
          aria-label={isMobileMenuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={isMobileMenuOpen}
          onClick={() => setIsMobileMenuOpen((prev) => !prev)}
        >
          {isMobileMenuOpen ? (
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          ) : (
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="4" y1="12" x2="20" y2="12" />
              <line x1="4" y1="6" x2="20" y2="6" />
              <line x1="4" y1="18" x2="20" y2="18" />
            </svg>
          )}
        </button>
      </div>

      {/* Mobile Drawer */}
      {isMobileMenuOpen && (
        <div className="user-mobile-drawer" role="dialog" aria-label="Mobile authenticated navigation">
          <form className="user-mobile-search" onSubmit={handleSearchSubmit} role="search">
            <input
              type="search"
              className="user-search-input"
              placeholder="Search products, brands..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <button type="submit" className="btn btn-primary user-mobile-search-btn">
              Search
            </button>
          </form>

          <nav className="user-mobile-nav">
            <NavLink to="/dashboard" end className="user-mobile-link" onClick={() => setIsMobileMenuOpen(false)}>
              Home
            </NavLink>
            <NavLink to="/dashboard/products" end className="user-mobile-link" onClick={() => setIsMobileMenuOpen(false)}>
              All Products
            </NavLink>
            <NavLink to="/dashboard/products/face-care" className="user-mobile-link" onClick={() => setIsMobileMenuOpen(false)}>
              Face Care
            </NavLink>
            <NavLink to="/dashboard/products/hair-care" className="user-mobile-link" onClick={() => setIsMobileMenuOpen(false)}>
              Hair Care
            </NavLink>
            <NavLink to="/dashboard/products/body-care" className="user-mobile-link" onClick={() => setIsMobileMenuOpen(false)}>
              Body Care
            </NavLink>
          </nav>

          <div className="user-mobile-account">
            <div className="user-mobile-email">{user?.email}</div>
            <Link to="/dashboard/profile" className="user-mobile-link" onClick={() => setIsMobileMenuOpen(false)}>
              My Profile
            </Link>
            <Link to="/dashboard/profile/edit" className="user-mobile-link" onClick={() => setIsMobileMenuOpen(false)}>
              {editProfileLabel}
            </Link>
            <Link
              to="/dashboard/profile?section=account"
              className="user-mobile-link"
              onClick={() => setIsMobileMenuOpen(false)}
            >
              My Account
            </Link>
            <button
              type="button"
              className="btn btn-primary user-mobile-logout-btn"
              onClick={handleLogout}
              disabled={isLoggingOut}
            >
              {isLoggingOut ? 'Logging out...' : 'Logout'}
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
