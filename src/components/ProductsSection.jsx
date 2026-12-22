import React from 'react';
import { Link } from 'react-router-dom';
import { PRODUCTS_DATA } from '../data/presentationData';
import './ProductsSection.css';

/**
 * ProductsSection Component
 *
 * Implements:
 * - Titled "Products"
 * - Three clickable categories: Face Care, Hair Care, Body Care
 * - Navigates to /products/face-care, /products/hair-care, /products/body-care
 * - Preserves existing layout, imagery, typography, and hover animations
 */
export default function ProductsSection() {
  return (
    <section id="products" className="products-section section-padding" aria-labelledby="products-title">
      <div className="container">
        <div className="section-header">
          <span className="section-eyebrow">Routine Disciplines</span>
          <h2 id="products-title" className="section-title">Products</h2>
          <p className="section-subtitle">
            A comprehensive preview of personal-care categories curated to support your individual wellness regimen.
          </p>
        </div>

        {/* 3 Clickable Category Cards */}
        <div className="products-categories-grid">
          {PRODUCTS_DATA.map((category) => (
            <Link
              key={category.id}
              to={category.route}
              className="category-card-link"
              aria-label={`Explore ${category.title} products`}
            >
              <article className="category-card">
                <div className="category-image-wrap">
                  <img
                    src={category.image}
                    alt={category.alt}
                    className="category-image"
                    width="400"
                    height="300"
                    loading="lazy"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                      e.currentTarget.parentElement.classList.add('category-fallback');
                    }}
                  />
                </div>
                <div className="category-content">
                  <h3 className="category-title">{category.title}</h3>
                  <p className="category-description">{category.description}</p>
                </div>
              </article>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
