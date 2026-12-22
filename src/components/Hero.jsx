import React from 'react';
import { HERO_DATA } from '../data/presentationData';
import './Hero.css';

/**
 * Hero Component
 *
 * Implements:
 * - Exact headline: "Your Personalized Care & Style Companion" (H1, strongest visual element)
 * - Exact supporting text: "Discover products and clothing recommendations tailored to your preferences."
 * - Balanced, spacious composition with text above an intentional personal-care visual triptych:
 *     - Skincare
 *     - Haircare
 *     - Body care
 * - Cohesive local imagery, graceful image fallback, no decorative clutter or extra buttons.
 */
export default function Hero() {
  return (
    <section id="hero" className="hero-section" aria-labelledby="hero-main-heading">
      <div className="container hero-container">
        {/* Hero Text Header Area */}
        <div className="hero-text-block">
          <h1 id="hero-main-heading" className="hero-headline">
            {HERO_DATA.headline}
          </h1>
          <p className="hero-subtext">
            {HERO_DATA.supportingText}
          </p>
        </div>

        {/* Visual Showcase: Skin, Hair, and Body Care */}
        <div className="hero-visual-grid" aria-label="Personal care disciplines overview">
          {HERO_DATA.visualItems.map((item) => (
            <div key={item.id} className="hero-card">
              <div className="hero-image-wrapper">
                <img
                  src={item.image}
                  alt={item.alt}
                  className="hero-image"
                  width="400"
                  height="300"
                  loading="eager"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                    e.currentTarget.parentElement.classList.add('image-fallback');
                  }}
                />
              </div>
              <div className="hero-card-meta">
                <h2 className="hero-card-title">{item.title}</h2>
                <p className="hero-card-subtitle">{item.subtitle}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
