import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import AboutSlider from '../components/AboutSlider';
import BrandsCarousel from '../components/BrandsCarousel';
import ClothingComingSoon from '../components/ClothingComingSoon';
import Header from '../components/Header';
import Hero from '../components/Hero';
import ProductsSection from '../components/ProductsSection';

const CURRENT_YEAR = new Date().getFullYear();

/**
 * GlowNest Landing Page
 * Preserves all existing landing page sections and interactions.
 */
export default function LandingPage() {
  const location = useLocation();
  const [activeAboutSlide, setActiveAboutSlide] = useState(() =>
    typeof location.state?.aboutSlide === 'number' ? location.state.aboutSlide : 0
  );

  useEffect(() => {
    const targetSection = location.state?.scrollTo;
    if (targetSection) {
      const el = document.getElementById(targetSection);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
      }
    }
  }, [location.state]);

  const handleSelectAboutSlide = (slideIndex) => {
    setActiveAboutSlide(slideIndex);
  };

  return (
    <div className="app-root" id="top">
      {/* Ambient Blue Edge Shading Overlay */}
      <div className="page-edge-shading" aria-hidden="true" />

      {/* Header & Navigation */}
      <Header onSelectAboutSlide={handleSelectAboutSlide} />

      {/* Main Page Landmark */}
      <main id="main-content">
        {/* 1. Hero */}
        <Hero />

        {/* 2. About Section Slider (2 slides) */}
        <AboutSlider
          activeSlideIndex={activeAboutSlide}
          onSlideChange={handleSelectAboutSlide}
        />

        {/* 3. Brands Image Carousel */}
        <BrandsCarousel />

        {/* 4. Products Category Presentation (3 categories) */}
        <ProductsSection />

        {/* 5. Clothing Section — Coming Soon */}
        <ClothingComingSoon />
      </main>

      {/* Minimal Project Footer */}
      <footer className="minimal-footer" role="contentinfo">
        <div className="container footer-container">
          <p className="footer-note">
            &copy; {CURRENT_YEAR} GlowNest &mdash; Personalized Care &amp; Style Companion. Final-year project preview.
          </p>
        </div>
      </footer>
    </div>
  );
}
