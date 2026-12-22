import React, { useRef } from 'react';
import { ABOUT_SLIDES } from '../data/presentationData';
import './AboutSlider.css';

/**
 * AboutSlider Component
 *
 * Implements:
 * - Exactly two slides:
 *     Slide 1: "About GlowNest" (unified care guidance & personal routine overview)
 *     Slide 2: "How GlowNest Works" (three planned steps)
 * - Controlled slide selection synchronized with Header dropdown
 * - Previous / Next navigation controls
 * - Two clearly labelled tab / slide selectors
 * - Touch swipe support for mobile
 * - Stable container height
 * - Reduced motion support & no autoplay
 * - Inactive slides do not trap keyboard focus
 */
export default function AboutSlider({ activeSlideIndex, onSlideChange }) {
  const touchStartXRef = useRef(null);
  const touchEndXRef = useRef(null);

  const totalSlides = ABOUT_SLIDES.length;

  const goToPrev = () => {
    const nextIndex = (activeSlideIndex - 1 + totalSlides) % totalSlides;
    onSlideChange(nextIndex);
  };

  const goToNext = () => {
    const nextIndex = (activeSlideIndex + 1) % totalSlides;
    onSlideChange(nextIndex);
  };

  // Touch Swipe Handlers
  const handleTouchStart = (e) => {
    touchStartXRef.current = e.targetTouches[0].clientX;
  };

  const handleTouchMove = (e) => {
    touchEndXRef.current = e.targetTouches[0].clientX;
  };

  const handleTouchEnd = () => {
    if (!touchStartXRef.current || !touchEndXRef.current) return;
    const distance = touchStartXRef.current - touchEndXRef.current;
    const minSwipeDistance = 45;

    if (distance > minSwipeDistance) {
      // Swiped left -> next
      goToNext();
    } else if (distance < -minSwipeDistance) {
      // Swiped right -> prev
      goToPrev();
    }
    touchStartXRef.current = null;
    touchEndXRef.current = null;
  };

  return (
    <section id="about" className="about-section section-padding" aria-label="About GlowNest">
      <div className="container">
        {/* Section Header with Slide Selectors / Tabs */}
        <div className="about-header-row">
          <div className="about-title-group">
            <span className="section-eyebrow">Discover GlowNest</span>
            <h2 className="section-title">Personal Care, Reimagined</h2>
          </div>

          {/* Clearly labelled slide selectors */}
          <div className="slider-tabs" role="tablist" aria-label="About section views">
            {ABOUT_SLIDES.map((slide, idx) => (
              <button
                key={slide.id}
                role="tab"
                id={`about-tab-${idx}`}
                aria-selected={activeSlideIndex === idx}
                aria-controls={`about-slide-panel-${idx}`}
                className={`slider-tab-btn ${activeSlideIndex === idx ? 'is-active' : ''}`}
                onClick={() => onSlideChange(idx)}
              >
                {slide.tabLabel}
              </button>
            ))}
          </div>
        </div>

        {/* Slider Viewport Container */}
        <div
          className="slider-viewport"
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
        >
          {ABOUT_SLIDES.map((slide, idx) => {
            const isActive = activeSlideIndex === idx;

            return (
              <div
                key={slide.id}
                id={`about-slide-panel-${idx}`}
                role="tabpanel"
                aria-labelledby={`about-tab-${idx}`}
                aria-hidden={!isActive}
                className={`slide-panel ${isActive ? 'is-active' : 'is-inactive'}`}
              >
                {/* Slide 1: About GlowNest */}
                {idx === 0 && (
                  <div className="slide-content-grid">
                    <div className="slide-text-col">
                      <h3 className="slide-heading">{slide.title}</h3>
                      <p className="slide-copy">{slide.copy}</p>

                      <ul className="slide-highlights-list" aria-label="Core aspects of GlowNest">
                        {slide.highlights.map((point, hIdx) => (
                          <li key={hIdx} className="slide-highlight-item">
                            <span className="bullet-indicator" aria-hidden="true" />
                            <span>{point}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="slide-image-col">
                      <div className="slide-image-frame">
                        <img
                          src={slide.image}
                          alt={slide.alt}
                          className="slide-image"
                          width="560"
                          height="420"
                          loading="lazy"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* Slide 2: How GlowNest Works (3 Planned Steps) */}
                {idx === 1 && (
                  <div className="slide-content-grid">
                    <div className="slide-text-col">
                      <h3 className="slide-heading">{slide.title}</h3>
                      <p className="slide-lead">{slide.lead}</p>

                      <ol className="steps-list" aria-label="How GlowNest works in three steps">
                        {slide.steps.map((step) => (
                          <li key={step.number} className="step-card">
                            <span className="step-badge" aria-hidden="true">{step.number}</span>
                            <div className="step-info">
                              <h4 className="step-title">{step.title}</h4>
                              <p className="step-desc">{step.description}</p>
                            </div>
                          </li>
                        ))}
                      </ol>
                    </div>

                    <div className="slide-image-col">
                      <div className="slide-image-frame">
                        <img
                          src={slide.image}
                          alt={slide.alt}
                          className="slide-image"
                          width="560"
                          height="420"
                          loading="lazy"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Slider Bottom Controls: Prev / Next Buttons & Indicators */}
        <div className="slider-bottom-controls">
          <div className="slide-dots-indicator" aria-label={`Slide ${activeSlideIndex + 1} of ${totalSlides}`}>
            {ABOUT_SLIDES.map((_, dotIdx) => (
              <button
                key={dotIdx}
                type="button"
                className={`slide-dot ${activeSlideIndex === dotIdx ? 'is-active' : ''}`}
                aria-label={`Go to slide ${dotIdx + 1}: ${ABOUT_SLIDES[dotIdx].tabLabel}`}
                onClick={() => onSlideChange(dotIdx)}
              />
            ))}
          </div>

          <div className="slider-arrows">
            <button
              type="button"
              className="btn-icon"
              onClick={goToPrev}
              aria-label="Previous slide"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="15 18 9 12 15 6" />
              </svg>
            </button>
            <button
              type="button"
              className="btn-icon"
              onClick={goToNext}
              aria-label="Next slide"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
