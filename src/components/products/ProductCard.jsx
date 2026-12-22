import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getProductPlaceholder } from '../../utils/productPlaceholders';

export default function ProductCard({ product }) {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [imageFailed, setImageFailed] = useState(false);

  const placeholderSrc = getProductPlaceholder(product.category, product.subcategory);
  const displaySrc = !imageFailed && product.image ? product.image : placeholderSrc;

  const handleViewMore = () => {
    navigate(isAuthenticated ? '/dashboard' : '/signup');
  };

  return (
    <article className="catalogue-card">
      <div className="catalogue-card-media">
        <img
          src={displaySrc}
          alt={product.productName}
          className="catalogue-card-img"
          width="320"
          height="320"
          loading="lazy"
          onError={() => {
            if (!imageFailed && product.image) {
              setImageFailed(true);
            }
          }}
        />
      </div>

      <div className="catalogue-card-body">
        <h2 className="catalogue-card-title">{product.productName}</h2>
        <button
          type="button"
          className="btn btn-primary catalogue-view-more-btn"
          onClick={handleViewMore}
        >
          View More
        </button>
      </div>
    </article>
  );
}
