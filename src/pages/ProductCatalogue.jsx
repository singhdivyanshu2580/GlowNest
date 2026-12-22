import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Header from '../components/Header';
import ProductGrid from '../components/products/ProductGrid';
import { fetchProductsByCategory } from '../services/productService';
import '../styles/ProductCatalogue.css';

const PAGE_LIMIT = 24;
const CURRENT_YEAR = new Date().getFullYear();

const CATEGORY_METADATA = {
  'face-care': {
    title: 'Explore Face Care Products',
    subtitle:
      'Browse facial cleansers, serums, moisturisers, and daily sun protection curated for your face care routine.',
  },
  'hair-care': {
    title: 'Explore Hair Care Products',
    subtitle:
      'Discover shampoos, conditioners, nourishing hair oils, and treatments tailored to scalp and hair wellness.',
  },
  'body-care': {
    title: 'Explore Body Care Products',
    subtitle:
      'Find gentle body washes, hydrating lotions, exfoliating scrubs, and everyday essentials for nourished skin.',
  },
};

export default function ProductCatalogue() {
  const { categorySlug } = useParams();
  const categoryMeta = CATEGORY_METADATA[categorySlug];

  const [catalogueState, setCatalogueState] = useState({
    slug: '',
    products: [],
    page: 1,
    total: 0,
    hasMore: false,
    error: '',
  });
  const [retryToken, setRetryToken] = useState(0);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState('');

  const isLoading = Boolean(categoryMeta) && catalogueState.slug !== categorySlug;

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    if (!categoryMeta) return undefined;

    const controller = new AbortController();
    let isActive = true;

    fetchProductsByCategory({
      categorySlug,
      page: 1,
      limit: PAGE_LIMIT,
      signal: controller.signal,
    })
      .then((data) => {
        if (!isActive) return;
        setCatalogueState({
          slug: categorySlug,
          products: data.products || [],
          page: 1,
          total: data.pagination?.total || 0,
          hasMore: Boolean(data.pagination?.hasMore),
          error: '',
        });
        setLoadMoreError('');
      })
      .catch((err) => {
        if (!isActive || err?.name === 'AbortError') return;
        setCatalogueState({
          slug: categorySlug,
          products: [],
          page: 1,
          total: 0,
          hasMore: false,
          error: err?.message || 'Unable to load products right now. Please try again.',
        });
      });

    return () => {
      isActive = false;
      controller.abort();
    };
  }, [categorySlug, categoryMeta, retryToken]);

  const handleRetry = () => {
    setCatalogueState((prev) => ({ ...prev, slug: '' }));
    setRetryToken((prev) => prev + 1);
  };

  const handleLoadMore = async () => {
    if (isLoadingMore || !catalogueState.hasMore) return;
    const nextPage = catalogueState.page + 1;
    setIsLoadingMore(true);
    setLoadMoreError('');

    try {
      const data = await fetchProductsByCategory({
        categorySlug,
        page: nextPage,
        limit: PAGE_LIMIT,
      });
      setCatalogueState((prev) => ({
        ...prev,
        products: [...prev.products, ...(data.products || [])],
        page: nextPage,
        total: data.pagination?.total || prev.total,
        hasMore: Boolean(data.pagination?.hasMore),
      }));
    } catch (err) {
      setLoadMoreError(err?.message || 'Unable to load more products. Please try again.');
    } finally {
      setIsLoadingMore(false);
    }
  };

  const { products, total, hasMore, error } = catalogueState;

  return (
    <div className="app-root">
      <div className="page-edge-shading" aria-hidden="true" />
      <Header />

      <main className="catalogue-main" id="main-content">
        <div className="container">
          {!categoryMeta ? (
            <div className="catalogue-state-box">
              <h1 className="catalogue-state-title">Category Not Found</h1>
              <p className="catalogue-state-text">
                The requested product category does not exist. Choose Face Care, Hair Care, or Body Care from the home page.
              </p>
              <Link to="/" className="btn btn-primary">
                Back to Home
              </Link>
            </div>
          ) : (
            <>
              <header className="catalogue-header">
                <Link to="/" state={{ scrollTo: 'products' }} className="catalogue-breadcrumb">
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <polyline points="15 18 9 12 15 6" />
                  </svg>
                  <span>Back to Categories</span>
                </Link>
                <h1 className="catalogue-heading">{categoryMeta.title}</h1>
                <p className="catalogue-subtitle">{categoryMeta.subtitle}</p>
              </header>

              {isLoading ? (
                <div className="catalogue-state-box" role="status" aria-live="polite">
                  <div className="catalogue-spinner" aria-hidden="true" />
                  <p className="catalogue-state-text">Loading products...</p>
                </div>
              ) : error ? (
                <div className="catalogue-state-box" role="alert">
                  <h2 className="catalogue-state-title">Unable to Load Products</h2>
                  <p className="catalogue-state-text">{error}</p>
                  <button type="button" className="btn btn-primary" onClick={handleRetry}>
                    Try Again
                  </button>
                </div>
              ) : products.length === 0 ? (
                <div className="catalogue-state-box">
                  <h2 className="catalogue-state-title">No Products Available</h2>
                  <p className="catalogue-state-text">
                    There are currently no products listed in this category.
                  </p>
                  <Link to="/" className="btn btn-secondary">
                    Return to Home
                  </Link>
                </div>
              ) : (
                <>
                  <ProductGrid products={products} />

                  {loadMoreError && (
                    <p className="catalogue-inline-error" role="alert">
                      {loadMoreError}
                    </p>
                  )}

                  <div className="catalogue-pagination">
                    <p className="catalogue-count-note">
                      Showing {products.length} of {total} products
                    </p>
                    {hasMore && (
                      <button
                        type="button"
                        className="btn btn-secondary catalogue-load-more-btn"
                        onClick={handleLoadMore}
                        disabled={isLoadingMore}
                      >
                        {isLoadingMore ? 'Loading...' : 'Load More'}
                      </button>
                    )}
                  </div>
                </>
              )}
            </>
          )}
        </div>
      </main>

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
