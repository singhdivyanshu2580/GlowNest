import React, { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import AuthInput from '../components/AuthInput';
import AuthLayout from '../components/AuthLayout';
import { useAuth } from '../context/AuthContext';
import { AuthServiceError } from '../services/authService';
import {
  getPasswordStrength,
  normalizeEmail,
  validateConfirmPassword,
  validateEmail,
  validateSignupPassword,
} from '../utils/validation';

export default function SignUp() {
  const navigate = useNavigate();
  const { isAuthenticated, isInitializing, signup } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [touched, setTouched] = useState({
    email: false,
    password: false,
    confirmPassword: false,
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPendingLegalNote, setShowPendingLegalNote] = useState(false);

  useEffect(() => {
    if (!successMessage) return undefined;
    const timer = setTimeout(() => {
      navigate('/login', {
        replace: true,
        state: {
          registeredEmail: normalizeEmail(email),
          notice: 'Account created successfully! Please log in to continue.',
        },
      });
    }, 1200);
    return () => clearTimeout(timer);
  }, [successMessage, navigate, email]);

  if (!isInitializing && isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  const strength = getPasswordStrength(password);

  const runFieldValidation = (fieldName, values = { email, password, confirmPassword }) => {
    if (fieldName === 'email') {
      return validateEmail(values.email);
    }
    if (fieldName === 'password') {
      return validateSignupPassword(values.password);
    }
    if (fieldName === 'confirmPassword') {
      return validateConfirmPassword(values.password, values.confirmPassword);
    }
    return '';
  };

  const handleBlur = (fieldName) => {
    setTouched((prev) => ({ ...prev, [fieldName]: true }));
    const err = runFieldValidation(fieldName);
    setFieldErrors((prev) => ({ ...prev, [fieldName]: err }));
  };

  const handleFieldChange = (fieldName, nextValue) => {
    const nextValues = {
      email,
      password,
      confirmPassword,
      [fieldName]: nextValue,
    };

    if (fieldName === 'email') setEmail(nextValue);
    if (fieldName === 'password') setPassword(nextValue);
    if (fieldName === 'confirmPassword') setConfirmPassword(nextValue);

    setFormError('');

    if (touched[fieldName]) {
      setFieldErrors((prev) => ({
        ...prev,
        [fieldName]: runFieldValidation(fieldName, nextValues),
      }));
    }

    if (fieldName === 'password' && touched.confirmPassword) {
      setFieldErrors((prev) => ({
        ...prev,
        confirmPassword: validateConfirmPassword(nextValues.password, nextValues.confirmPassword),
      }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting || successMessage) return;

    const cleanEmail = normalizeEmail(email);
    setEmail(cleanEmail);

    const nextErrors = {
      email: validateEmail(cleanEmail),
      password: validateSignupPassword(password),
      confirmPassword: validateConfirmPassword(password, confirmPassword),
    };

    setTouched({ email: true, password: true, confirmPassword: true });
    setFieldErrors(nextErrors);
    setFormError('');

    if (nextErrors.email || nextErrors.password || nextErrors.confirmPassword) {
      return;
    }

    setIsSubmitting(true);
    try {
      await signup({
        email: cleanEmail,
        password,
        confirmPassword,
      });
      setSuccessMessage('Account created successfully! Redirecting you to Log in...');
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
      heading="Create your GlowNest account"
      subtitle="Start your personalized skin, hair and body care journey."
    >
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

      {successMessage && (
        <div className="auth-alert auth-alert-success" role="status" aria-live="polite">
          <span className="auth-alert-icon" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <polyline points="20 6 9 17 4 12" />
            </svg>
          </span>
          <span>{successMessage}</span>
        </div>
      )}

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <AuthInput
          id="signup-email"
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
          isSuccess={touched.email && !fieldErrors.email && Boolean(email.trim())}
          disabled={isSubmitting || Boolean(successMessage)}
        />

        <AuthInput
          id="signup-password"
          name="password"
          type="password"
          icon="lock"
          label="Password"
          placeholder="Enter at least 8 characters"
          autoComplete="new-password"
          value={password}
          onChange={(e) => handleFieldChange('password', e.target.value)}
          onBlur={() => handleBlur('password')}
          error={fieldErrors.password}
          isSuccess={touched.password && !fieldErrors.password && password.length >= 8}
          disabled={isSubmitting || Boolean(successMessage)}
          hint="Must contain at least 8 characters. Long passwords and passphrases are supported."
          extraFooter={
            password.length > 0 && (
              <div className="password-strength-block" aria-live="polite">
                <div className="password-strength-bars" aria-hidden="true">
                  {[1, 2, 3, 4].map((step) => (
                    <span
                      key={step}
                      className={`password-strength-bar tone-${strength.tone} ${
                        step <= strength.level ? 'is-active' : ''
                      }`}
                    />
                  ))}
                </div>
                <span className="password-strength-label">
                  Password strength: {strength.label}
                </span>
              </div>
            )
          }
        />

        <AuthInput
          id="signup-confirm-password"
          name="confirmPassword"
          type="password"
          icon="lock"
          label="Confirm Password"
          placeholder="Re-enter your password"
          autoComplete="new-password"
          value={confirmPassword}
          onChange={(e) => handleFieldChange('confirmPassword', e.target.value)}
          onBlur={() => handleBlur('confirmPassword')}
          error={fieldErrors.confirmPassword}
          isSuccess={
            touched.confirmPassword &&
            !fieldErrors.confirmPassword &&
            confirmPassword.length > 0 &&
            confirmPassword === password
          }
          disabled={isSubmitting || Boolean(successMessage)}
        />

        <button
          type="submit"
          className="btn btn-primary auth-submit-btn"
          disabled={isSubmitting || Boolean(successMessage)}
        >
          {isSubmitting ? (
            <>
              <span className="auth-spinner" aria-hidden="true" />
              <span>Creating Account...</span>
            </>
          ) : (
            'Sign Up'
          )}
        </button>
      </form>

      <p className="auth-switch-prompt">
        Already have an account?
        <Link to="/login" className="auth-switch-link">
          Log in
        </Link>
      </p>

      <p className="auth-legal-statement">
        By creating an account, you agree to our{' '}
        <button
          type="button"
          className="auth-legal-link-btn"
          onClick={() => setShowPendingLegalNote((prev) => !prev)}
          aria-expanded={showPendingLegalNote}
        >
          Terms of Use
        </button>{' '}
        and{' '}
        <button
          type="button"
          className="auth-legal-link-btn"
          onClick={() => setShowPendingLegalNote((prev) => !prev)}
          aria-expanded={showPendingLegalNote}
        >
          Privacy Policy
        </button>{' '}
        (pending).
      </p>

      {showPendingLegalNote && (
        <p className="auth-pending-note" role="note">
          Terms of Use and Privacy Policy pages are pending publication and will be linked here prior to production launch.
        </p>
      )}
    </AuthLayout>
  );
}
