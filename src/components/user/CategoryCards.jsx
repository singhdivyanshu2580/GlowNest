import React from 'react';
import { Link } from 'react-router-dom';

const CATEGORY_VISUALS = {
  all: {
    image: '/assets/about-glownest.jpg',
    description: 'Browse the complete catalogue across skin, hair, and body care essentials.',
  },
  'face-care': {
    image: '/assets/product-skincare.jpg',
    description: 'Cleansers, serums, moisturisers, sunscreens, and targeted facial treatments.',
  },
  'hair-care': {
    image: '/assets/product-haircare.jpg',
    description: 'Shampoos, conditioners, nourishing hair oils, masks, and scalp care.',
  },
  'body-care': {
    image: '/assets/product-bodycare.jpg',
    description: 'Body washes, hydrating lotions, scrubs, and everyday body care formulas.',
  },
};

export default function CategoryCards({ categories = [], isLoading = false }) {
  const displayList =
    categories.length > 0
      ? categories
      : [
          { slug: 'all', name: 'All Products', count: null, route: '/dashboard/products' },
          { slug: 'face-care', name: 'Face Care', count: null, route: '/dashboard/products/face-care' },
          { slug: 'hair-care', name: 'Hair Care', count: null, route: '/dashboard/products/hair-care' },
          { slug: 'body-care', name: 'Body Care', count: null, route: '/dashboard/products/body-care' },
        ];

  return (
    <section className="user-section" aria-labelledby="user-categories-heading">
      <div className="user-section-header">
        <div>
          <span className="user-section-kicker">Catalogue Categories</span>
          <h2 id="user-categories-heading" className="user-section-title">
            Explore Product Categories
          </h2>
        </div>
      </div>

      <div className="user-categories-grid">
        {displayList.map((cat) => {
          const visual = CATEGORY_VISUALS[cat.slug] || CATEGORY_VISUALS.all;
          return (
            <article key={cat.slug} className="user-category-card">
              <div className="user-category-media">
                <img
                  src={visual.image}
                  alt={cat.name}
                  className="user-category-img"
                  width="320"
                  height="210"
                  loading="lazy"
                />
                <span className="user-category-count-pill">
                  {isLoading && cat.count === null
                    ? 'Loading...'
                    : `${cat.count ?? 0} Products`}
                </span>
              </div>
              <div className="user-category-body">
                <h3 className="user-category-title">{cat.name}</h3>
                <p className="user-category-desc">{visual.description}</p>
                <Link to={cat.route} className="btn btn-secondary user-category-btn">
                  Explore Products
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
