import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { getProductPlaceholder } from '../../utils/productPlaceholders';

export default function AuthenticatedProductCard({ product }) {
  const location = useLocation();
  const [imageFailed, setImageFailed] = useState(false);

  const placeholderSrc = getProductPlaceholder(product.category, product.subcategory);
  const displaySrc = !imageFailed && product.image ? product.image : placeholderSrc;

  const formattedPrice =
    typeof product.price === 'number'
      ? `₹${product.price.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`
      : 'Price unavailable';

  const returnTo = `${location.pathname}${location.search}`;
  const hasValidLink = Boolean(product.hasValidProductLink && product.productLink);

  return (
    <article className="auth-product-card">
      <Link
        to={`/dashboard/products/${encodeURIComponent(product.productId)}`}
        state={{ fromCatalogue: returnTo }}
        className="auth-product-media"
        aria-label={`View details for ${product.productName}`}
      >
        <img
          src={displaySrc}
          alt={product.productName}
          className="auth-product-img"
          width="280"
          height="280"
          loading="lazy"
          onError={() => {
            if (!imageFailed && product.image) {
              setImageFailed(true);
            }
          }}
        />
      </Link>

      <div className="auth-product-body">
        <div className="auth-product-meta-row">
          <span className="auth-product-brand">{product.brand}</span>
          <span className="auth-product-subcat">{product.subcategory || product.category}</span>
        </div>

        <h3 className="auth-product-title">{product.productName}</h3>

        <p className="auth-product-price">{formattedPrice}</p>

        <div className="auth-product-actions">
          <Link
            to={`/dashboard/products/${encodeURIComponent(product.productId)}`}
            state={{ fromCatalogue: returnTo }}
            className="btn btn-secondary auth-product-btn"
          >
            View More
          </Link>

          {hasValidLink ? (
            <a
              href={product.productLink}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary auth-product-btn"
            >
              Buy Now
            </a>
          ) : (
            <button
              type="button"
              className="btn btn-primary auth-product-btn"
              disabled
              title="Purchase link unavailable."
            >
              Purchase link unavailable.
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
