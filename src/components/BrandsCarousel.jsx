import React, { useState } from 'react';
import { BRANDS_DATA } from '../data/presentationData';
import './BrandsCarousel.css';

/**
 * BrandsCarousel Component
 *
 * Displays all 30 GlowNest personal care brands with their logos and names
 * in a continuous, smooth horizontal scrolling strip.
 * Hovering or toggling pause halts motion for comfortable viewing.
 */
export default function BrandsCarousel() {
  const [isPaused, setIsPaused] = useState(false);

  return (
    <section id="brands" className="brands-section section-padding" aria-labelledby="brands-title">
      <div className="container">
        <div className="brands-header-row">
          <div>
            <span className="section-eyebrow">Curated Formulations</span>
            <h2 id="brands-title" className="section-title">Brands</h2>
            <p className="brands-intro">
              Explore trusted skin, hair, and body care labels featured across the GlowNest catalogue.
            </p>
          </div>

          <div className="brands-controls">
            <button
              type="button"
              className="btn-icon"
              onClick={() => setIsPaused((prev) => !prev)}
              aria-label={isPaused ? 'Resume brand carousel' : 'Pause brand carousel'}
              aria-pressed={isPaused}
              title={isPaused ? 'Resume scrolling' : 'Pause scrolling'}
            >
              {isPaused ? (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <polygon points="6 4 20 12 6 20 6 4" />
                </svg>
              ) : (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <rect x="6" y="4" width="4" height="16" rx="1" />
                  <rect x="14" y="4" width="4" height="16" rx="1" />
                </svg>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Seamless Continuous Horizontal Brand Strip */}
      <div
        className={`brands-carousel-viewport ${isPaused ? 'is-paused' : ''}`}
        aria-label="Featured personal care brands"
      >
        <div className="brands-carousel-track">
          {/* Primary list */}
          {BRANDS_DATA.map((brand) => (
            <div key={brand.id} className="brand-tile">
              <div className="brand-tile-inner">
                <div className="brand-logo-box">
                  <img
                    src={brand.image}
                    alt={`${brand.label} logo`}
                    className="brand-logo-img-item"
                    loading="lazy"
                  />
                </div>
                <h3 className="brand-tile-label">{brand.label}</h3>
              </div>
            </div>
          ))}

          {/* Duplicate set for seamless infinite horizontal loop */}
          {BRANDS_DATA.map((brand) => (
            <div key={`${brand.id}-dup`} className="brand-tile" aria-hidden="true">
              <div className="brand-tile-inner">
                <div className="brand-logo-box">
                  <img
                    src={brand.image}
                    alt=""
                    className="brand-logo-img-item"
                    loading="lazy"
                  />
                </div>
                <span className="brand-tile-label">{brand.label}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
