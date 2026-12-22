import React, { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import UserLayout from '../../components/user/UserLayout';
import { fetchAuthenticatedProductDetails } from '../../services/productService';
import { fetchProfileCompletion } from '../../services/profileService';
import { getProductPlaceholder } from '../../utils/productPlaceholders';
import '../../styles/ProductDetails.css';

export default function ProductDetails() {
  const { productId } = useParams();
  const location = useLocation();

  const [product, setProduct] = useState(null);
  const [profileCompleted, setProfileCompleted] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [imageFailed, setImageFailed] = useState(false);

  const backToUrl = location.state?.fromCatalogue || '/dashboard/products';

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    const controller = new AbortController();
    let active = true;

    Promise.all([
      fetchAuthenticatedProductDetails(productId, controller.signal),
      fetchProfileCompletion(controller.signal).catch(() => ({ profileCompleted: false })),
    ])
      .then(([prodRes, compRes]) => {
        if (!active) return;
        setProduct(prodRes.product || null);
        setProfileCompleted(Boolean(compRes?.profileCompleted));
        setImageFailed(false);
        setError('');
      })
      .catch((err) => {
        if (!active || err?.name === 'AbortError') return;
        setError(err?.message || 'Unable to load product details.');
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [productId]);

  const placeholderSrc = product
    ? getProductPlaceholder(product.category, product.subcategory)
    : '/assets/products/placeholders/default-product.svg';
  const displaySrc = !imageFailed && product?.image ? product.image : placeholderSrc;

  const formattedPrice =
    typeof product?.price === 'number'
      ? `₹${product.price.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`
      : 'Information not available.';

  const hasValidLink = Boolean(product?.hasValidProductLink && product?.productLink);

  return (
    <UserLayout profileCompleted={profileCompleted}>
      <div className="container product-details-container">
        <div className="product-details-back-row">
          <Link to={backToUrl} className="catalogue-breadcrumb">
            &larr; Back to Products
          </Link>
        </div>

        {isLoading ? (
          <div className="user-loading-box" role="status">
            <div className="catalogue-spinner" aria-hidden="true" />
            <p>Loading product details...</p>
          </div>
        ) : error || !product ? (
          <div className="user-empty-box" role="alert">
            <h2>Product Unavailable</h2>
            <p>{error || 'The requested product could not be found.'}</p>
            <Link to={backToUrl} className="btn btn-primary">
              Back to Products
            </Link>
          </div>
        ) : (
          <article className="product-details-card">
            {/* Left Section: Large Image or Placeholder */}
            <div className="product-details-media">
              <img
                src={displaySrc}
                alt={product.productName}
                className="product-details-img"
                width="420"
                height="420"
                onError={() => {
                  if (!imageFailed && product.image) {
                    setImageFailed(true);
                  }
                }}
              />
            </div>

            {/* Right Section: Verified Customer-Facing Attributes */}
            <div className="product-details-info">
              <div className="product-details-badges">
                <span className="product-details-brand-pill">{product.brand}</span>
                <span className="product-details-cat-pill">
                  {product.category} &middot; {product.subcategory}
                </span>
              </div>

              <h1 className="product-details-title">{product.productName}</h1>

              <p className="product-details-price">{formattedPrice}</p>

              <div className="product-details-attrs">
                <div className="product-attr-box">
                  <span className="product-attr-label">Category</span>
                  <span className="product-attr-value">{product.category || 'Information not available.'}</span>
                </div>

                <div className="product-attr-box">
                  <span className="product-attr-label">Subcategory</span>
                  <span className="product-attr-value">{product.subcategory || 'Information not available.'}</span>
                </div>

                <div className="product-attr-box">
                  <span className="product-attr-label">Target Gender</span>
                  <span className="product-attr-value">{product.gender || 'Information not available.'}</span>
                </div>

                <div className="product-attr-box">
                  <span className="product-attr-label">Suitable Skin / Hair Type</span>
                  <span className="product-attr-value">
                    {product.suitableType || 'Information not available.'}
                  </span>
                </div>

                <div className="product-attr-box">
                  <span className="product-attr-label">Targeted Concerns</span>
                  <span className="product-attr-value">
                    {product.concern || 'Information not available.'}
                  </span>
                </div>

                <div className="product-attr-box">
                  <span className="product-attr-label">Product Code</span>
                  <span className="product-attr-value">{product.productId}</span>
                </div>
              </div>

              <div className="product-details-actions">
                {hasValidLink ? (
                  <a
                    href={product.productLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-primary product-details-buy-btn"
                  >
                    Buy Now
                  </a>
                ) : (
                  <button
                    type="button"
                    className="btn btn-primary product-details-buy-btn"
                    disabled
                  >
                    Purchase link unavailable.
                  </button>
                )}

                <Link to={backToUrl} className="btn btn-secondary">
                  Back to Products
                </Link>
              </div>

              {hasValidLink && (
                <p className="product-details-note">
                  Clicking Buy Now opens the external retailer page in a new browser tab.
                </p>
              )}
            </div>
          </article>
        )}
      </div>
    </UserLayout>
  );
}
