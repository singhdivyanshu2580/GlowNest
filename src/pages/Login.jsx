import React, { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import AuthInput from '../components/AuthInput';
import AuthLayout from '../components/AuthLayout';
import { useAuth } from '../context/AuthContext';
import { AuthServiceError } from '../services/authService';
import { normalizeEmail, validateEmail, validateLoginPassword } from '../utils/validation';

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated, isInitializing, login } = useAuth();

  const prefilledEmail = location.state?.registeredEmail || '';
  const initialNotice = location.state?.notice || '';

  const [email, setEmail] = useState(prefilledEmail);
  const [password, setPassword] = useState('');
  const [touched, setTouched] = useState({ email: false, password: false });
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isInitializing && isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  const validateField = (fieldName, values = { email, password }) => {
    if (fieldName === 'email') return validateEmail(values.email);
    if (fieldName === 'password') return validateLoginPassword(values.password);
    return '';
  };

  const handleBlur = (fieldName) => {
    setTouched((prev) => ({ ...prev, [fieldName]: true }));
    setFieldErrors((prev) => ({
      ...prev,
      [fieldName]: validateField(fieldName),
    }));
  };

  const handleFieldChange = (fieldName, nextValue) => {
    const nextValues = { email, password, [fieldName]: nextValue };
    if (fieldName === 'email') setEmail(nextValue);
    if (fieldName === 'password') setPassword(nextValue);

    setFormError('');
    if (touched[fieldName]) {
      setFieldErrors((prev) => ({
        ...prev,
        [fieldName]: validateField(fieldName, nextValues),
      }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    const cleanEmail = normalizeEmail(email);
    setEmail(cleanEmail);

    const nextErrors = {
      email: validateEmail(cleanEmail),
      password: validateLoginPassword(password),
    };

    setTouched({ email: true, password: true });
    setFieldErrors(nextErrors);
    setFormError('');

    if (nextErrors.email || nextErrors.password) {
      return;
    }

    setIsSubmitting(true);
    try {
      await login({ email: cleanEmail, password });
      const redirectTo = location.state?.from?.pathname || '/dashboard';
      navigate(redirectTo, { replace: true });
    } catch (error) {
      if (error instanceof AuthServiceError) {
        if (error.fieldErrors && Object.keys(error.fieldErrors).length > 0) {
          setFieldErrors((prev) => ({ ...prev, ...error.fieldErrors }));
        }
        setFormError(error.message);
      } else {
        setFormError('Unable to connect to the server. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthLayout
      heading="Welcome back to GlowNest"
      subtitle="Log in to continue your personalized care journey."
    >
      {initialNotice && !formError && (
        <div className="auth-alert auth-alert-success" role="status" aria-live="polite">
          <span className="auth-alert-icon" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <polyline points="20 6 9 17 4 12" />
            </svg>
          </span>
          <span>{initialNotice}</span>
        </div>
      )}

      {formError && (
        <div className="auth-alert auth-alert-error" role="alert">
          <span className="auth-alert-icon" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
          </span>
          <span>{formError}</span>
        </div>
      )}

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <AuthInput
          id="login-email"
          name="email"
          type="email"
          icon="email"
          label="Email Address"
          placeholder="you@example.com"
          autoComplete="email"
          value={email}
          onChange={(e) => handleFieldChange('email', e.target.value)}
          onBlur={() => handleBlur('email')}
          error={fieldErrors.email}
          disabled={isSubmitting}
        />

        <AuthInput
          id="login-password"
          name="password"
          type="password"
          icon="lock"
          label="Password"
          placeholder="Enter your password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => handleFieldChange('password', e.target.value)}
          onBlur={() => handleBlur('password')}
          error={fieldErrors.password}
          disabled={isSubmitting}
        />

        <button
          type="submit"
          className="btn btn-primary auth-submit-btn"
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <>
              <span className="auth-spinner" aria-hidden="true" />
              <span>Logging In...</span>
            </>
          ) : (
            'Log In'
          )}
        </button>
      </form>

      <p className="auth-switch-prompt">
        Don&apos;t have an account?
        <Link to="/signup" className="auth-switch-link">
          Sign up
        </Link>
      </p>
    </AuthLayout>
  );
}
