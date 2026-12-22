const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const MIN_PASSWORD_LENGTH = 8;

/**
 * Trim surrounding whitespace and lowercase email consistently.
 */
export function normalizeEmail(rawEmail) {
  if (typeof rawEmail !== 'string') return '';
  return rawEmail.trim().toLowerCase();
}

export function validateEmail(rawEmail) {
  const normalized = normalizeEmail(rawEmail);
  if (!normalized || normalized.length > 255 || !EMAIL_REGEX.test(normalized)) {
    return 'Please enter a valid email address.';
  }
  return '';
}

export function validateSignupPassword(password) {
  if (typeof password !== 'string' || password.length < MIN_PASSWORD_LENGTH) {
    return 'Password must contain at least 8 characters.';
  }
  return '';
}

export function validateConfirmPassword(password, confirmPassword) {
  if (typeof confirmPassword !== 'string' || confirmPassword.length === 0) {
    return 'Please confirm your password.';
  }
  if (password !== confirmPassword) {
    return 'Passwords do not match.';
  }
  return '';
}

export function validateLoginPassword(password) {
  if (typeof password !== 'string' || password.length === 0) {
    return 'Password is required.';
  }
  return '';
}

/**
 * Evaluate password strength for optional visual feedback without rejecting valid passphrases.
 */
export function getPasswordStrength(password) {
  if (!password) {
    return { level: 0, label: '', tone: 'neutral' };
  }
  let score = 0;
  if (password.length >= 8) score += 1;
  if (password.length >= 12) score += 1;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;

  if (password.length < 8) {
    return { level: 1, label: 'Too short', tone: 'weak' };
  }
  if (score <= 2) {
    return { level: 2, label: 'Fair', tone: 'fair' };
  }
  if (score === 3) {
    return { level: 3, label: 'Good', tone: 'good' };
  }
  return { level: 4, label: 'Strong', tone: 'strong' };
}
