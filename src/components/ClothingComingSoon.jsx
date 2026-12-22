import React from 'react';
import { CLOTHING_DATA } from '../data/presentationData';
import './ClothingComingSoon.css';

/**
 * ClothingComingSoon Component
 *
 * Implements:
 * - Titled "Clothing" with visible "Coming Soon" badge
 * - Headline: "Preview your style before you try it on."
 * - Description: "A planned virtual try-on experience where you can enter your age, weight, gender, height, and clothing size, then upload a garment image to generate a personalized model preview."
 * - Qualification disclaimer: "Visual previews would estimate appearance and fit. Exact sizing and fit cannot be guaranteed from these inputs alone."
 * - Non-interactive visual labels for planned inputs (Age, Weight, Gender, Height, Clothing size, Garment image)
 * - Restrained editorial fashion visual
 * - Strictly future-feature communication (NO active inputs, upload buttons, AI generation, or waitlists)
 */
export default function ClothingComingSoon() {
  return (
    <section id="clothing" className="clothing-section section-padding" aria-labelledby="clothing-heading">
      <div className="container">
        <div className="clothing-card">
          <div className="clothing-text-col">
            {/* Header with Title and Coming Soon Badge */}
            <div className="clothing-badge-row">
              <span className="section-eyebrow">{CLOTHING_DATA.sectionTitle}</span>
              <span className="badge-coming-soon" aria-label="Feature status: Coming Soon">
                {CLOTHING_DATA.badge}
              </span>
            </div>

            <h2 id="clothing-heading" className="clothing-headline">
              {CLOTHING_DATA.headline}
            </h2>

            <p className="clothing-description">
              {CLOTHING_DATA.description}
            </p>

            {/* Planned Inputs: Non-interactive labels */}
            <div className="planned-inputs-container">
              <span className="planned-inputs-heading">Planned Profile Inputs</span>
              <div className="planned-labels-grid" role="list" aria-label="Planned virtual try-on parameters">
                {CLOTHING_DATA.plannedInputs.map((input, idx) => (
                  <div key={idx} className="planned-label-item" role="listitem">
                    <span className="planned-label-dot" aria-hidden="true" />
                    <span className="planned-label-text">{input.label}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Readability Qualification Disclaimer */}
            <div className="clothing-qualification" role="note">
              <svg className="qualification-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="16" x2="12" y2="12" />
                <line x1="12" y1="8" x2="12.01" y2="8" />
              </svg>
              <p className="qualification-text">
                {CLOTHING_DATA.qualification}
              </p>
            </div>
          </div>

          {/* Visual Column: Restrained Fashion Studio Visual */}
          <div className="clothing-image-col">
            <div className="clothing-image-frame">
              <img
                src={CLOTHING_DATA.image}
                alt={CLOTHING_DATA.alt}
                className="clothing-image"
                width="500"
                height="620"
                loading="lazy"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                  e.currentTarget.parentElement.classList.add('clothing-fallback');
                }}
              />
              <div className="clothing-image-caption" aria-hidden="true">
                <span>Styling Preview Studio &bull; In Development</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
