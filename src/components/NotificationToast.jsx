import React, { useEffect } from 'react';
import './NotificationToast.css';

/**
 * NotificationToast
 * Accessible announcement container for unavailable actions (Log in / Get Started).
 * Uses role="status" and aria-live="polite" to notify assistive tech without modal interruption.
 */
export default function NotificationToast({ message, type = 'info', onClose }) {
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => {
      onClose();
    }, 4500);
    return () => clearTimeout(timer);
  }, [message, onClose]);

  if (!message) return null;

  return (
    <div
      className="notification-toast-container"
      role="status"
      aria-live="polite"
      aria-atomic="true"
    >
      <div className={`notification-toast notification-${type}`}>
        <div className="notification-icon" aria-hidden="true">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="16" x2="12" y2="12" />
            <line x1="12" y1="8" x2="12.01" y2="8" />
          </svg>
        </div>
        <p className="notification-message">{message}</p>
        <button
          type="button"
          className="notification-close"
          onClick={onClose}
          aria-label="Dismiss notification"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      </div>
    </div>
  );
}
