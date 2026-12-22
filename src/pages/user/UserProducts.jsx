import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import AuthenticatedProductCard from '../../components/products/AuthenticatedProductCard';
import ProductFilters from '../../components/products/ProductFilters';
import ProductSearch from '../../components/products/ProductSearch';
import UserLayout from '../../components/user/UserLayout';
import {
  fetchAuthenticatedFilterOptions,
  fetchAuthenticatedProducts,
} from '../../services/productService';
import { fetchUserProfile } from '../../services/profileService';
import '../../styles/UserProducts.css';

const PAGE_LIMIT = 24;

const PAGE_HEADERS = {
  all: {
    title: 'All Personal Care Products',
    subtitle: 'Browse, filter, and search the complete GlowNest database across all categories.',
  },
  'face-care': {
    title: 'Face Care Products',
    subtitle: 'Filter cleansers, serums, moisturisers, and sun protection by skin type and concern.',
  },
  'hair-care': {
    title: 'Hair Care Products',
    subtitle: 'Discover shampoos, conditioners, oils, and masks filtered by hair and scalp needs.',
  },
  'body-care': {
    title: 'Body Care Products',
    subtitle: 'Explore body washes, lotions, scrubs, and deodorants matched to your preferences.',
  },
};

const CATEGORY_TO_SLUG = {
  'Face Care': 'face-care',
  'Hair Care': 'hair-care',
  'Body Care': 'body-care',
};

function parseFiltersFromSearchParams(searchParams) {
  return {
    categories: searchParams.getAll('categories'),
    brands: searchParams.getAll('brand'),
    subcategories: searchParams.getAll('subcategory'),
    suitableTypes: searchParams.getAll('suitableType'),
    concerns: searchParams.getAll('concern'),
    gender: searchParams.get('gender') || 'all',
    minPrice: searchParams.get('minPrice') || '',
    maxPrice: searchParams.get('maxPrice') || '',
    search: searchParams.get('search') || '',
    sort: searchParams.get('sort') || 'default',
  };
}

function buildSearchParamsFromFilters(filters) {
  const params = new URLSearchParams();
  filters.categories.forEach((v) => params.append('categories', v));
  filters.brands.forEach((v) => params.append('brand', v));
  filters.subcategories.forEach((v) => params.append('subcategory', v));
  filters.suitableTypes.forEach((v) => params.append('suitableType', v));
  filters.concerns.forEach((v) => params.append('concern', v));
  if (filters.gender && filters.gender !== 'all') params.set('gender', filters.gender);
  if (filters.minPrice !== '') params.set('minPrice', String(filters.minPrice));
  if (filters.maxPrice !== '') params.set('maxPrice', String(filters.maxPrice));
  if (filters.search.trim()) params.set('search', filters.search.trim());
  if (filters.sort && filters.sort !== 'default') params.set('sort', filters.sort);
  return params;
}

export default function UserProducts({ categorySlug = 'all' }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const filters = useMemo(() => parseFiltersFromSearchParams(searchParams), [searchParams]);

  const [filterMetadata, setFilterMetadata] = useState(null);
  const [profile, setProfile] = useState(null);
  const [products, setProducts] = useState([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const [profilePrompt, setProfilePrompt] = useState('');
  const [isMobileFiltersOpen, setIsMobileFiltersOpen] = useState(false);

  const headerInfo = PAGE_HEADERS[categorySlug] || PAGE_HEADERS.all;

  // Load filter metadata and user profile when category changes
  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    Promise.all([
      fetchAuthenticatedFilterOptions(categorySlug, controller.signal),
      fetchUserProfile(controller.signal),
    ])
      .then(([filterRes, profileRes]) => {
        if (!active) return;
        setFilterMetadata(filterRes.filters || null);
        setProfile(profileRes.profile || null);
      })
      .catch((err) => {
        if (!active || err?.name === 'AbortError') return;
        setError(err?.message || 'Unable to load product filters.');
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [categorySlug]);

  // Fetch matching products whenever categorySlug or URL filters change
  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    fetchAuthenticatedProducts(
      {
        category: categorySlug,
        ...filters,
        page: 1,
        limit: PAGE_LIMIT,
      },
      controller.signal
    )
      .then((res) => {
        if (!active) return;
        setProducts(res.products || []);
        setPage(1);
        setTotal(res.pagination?.total || 0);
        setHasMore(Boolean(res.pagination?.hasMore));
        setError('');
        setIsLoading(false);
      })
      .catch((err) => {
        if (!active || err?.name === 'AbortError') return;
        setError(err?.message || 'Unable to load products.');
        setIsLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [categorySlug, filters]);

  const applyNewFilters = (nextFilters) => {
    setProfilePrompt('');
    setIsLoading(true);
    setSearchParams(buildSearchParamsFromFilters(nextFilters), { replace: true });
  };

  const handleToggleMulti = (field, value) => {
    const current = filters[field] || [];
    const nextList = current.includes(value)
      ? current.filter((item) => item !== value)
      : [...current, value];
    applyNewFilters({ ...filters, [field]: nextList });
  };

  const handleUpdateFilter = (field, value) => {
    applyNewFilters({ ...filters, [field]: value });
  };

  const handleClearAll = () => {
    applyNewFilters({
      categories: [],
      brands: [],
      subcategories: [],
      suitableTypes: [],
      concerns: [],
      gender: 'all',
      minPrice: '',
      maxPrice: '',
      search: '',
      sort: 'default',
    });
  };

  const handleApplyProfile = () => {
    if (!profile || !profile.profileCompleted) {
      setProfilePrompt('Your profile is incomplete. Complete your profile to apply saved preferences.');
      return;
    }

    const next = {
      categories: [],
      brands: (profile.preferredBrands || []).filter((b) => b !== 'No Brand Preference'),
      subcategories: [],
      suitableTypes: [],
      concerns: [],
      gender: 'all',
      minPrice: profile.minBudget !== null && profile.minBudget !== undefined ? String(profile.minBudget) : '',
      maxPrice: profile.maxBudget !== null && profile.maxBudget !== undefined ? String(profile.maxBudget) : '',
      search: filters.search,
      sort: filters.sort,
    };

    const gPref = (profile.productGenderPreference || '').toLowerCase();
    if (gPref.includes('men')) next.gender = 'male';
    else if (gPref.includes('women')) next.gender = 'female';
    else if (gPref.includes('unisex')) next.gender = 'unisex';

    if (categorySlug === 'all') {
      const cats = profile.preferredCategories || [];
      if (!cats.includes('All Categories')) {
        next.categories = cats.filter((c) => Boolean(CATEGORY_TO_SLUG[c]));
      }
      if (profile.faceSkinType && profile.faceSkinType !== 'Not sure') {
        next.suitableTypes.push(profile.faceSkinType);
      }
      if (profile.scalpType && profile.scalpType !== 'Not sure') {
        next.suitableTypes.push(profile.scalpType);
      }
      if (profile.bodySkinType && profile.bodySkinType !== 'Not sure') {
        next.suitableTypes.push(profile.bodySkinType);
      }
      next.concerns = [
        ...(profile.faceConcerns || []),
        ...(profile.hairConcerns || []),
        ...(profile.bodyConcerns || []),
      ].filter((c) => c !== 'No specific concern' && c !== 'Other');
    } else if (categorySlug === 'face-care') {
      if (profile.faceSkinType && profile.faceSkinType !== 'Not sure') {
        next.suitableTypes = [profile.faceSkinType];
      }
      next.concerns = (profile.faceConcerns || []).filter(
        (c) => c !== 'No specific concern' && c !== 'Other'
      );
      next.subcategories = profile.preferredFaceProducts || [];
    } else if (categorySlug === 'hair-care') {
      if (profile.scalpType && profile.scalpType !== 'Not sure') {
        next.suitableTypes = [profile.scalpType];
      }
      next.concerns = (profile.hairConcerns || []).filter(
        (c) => c !== 'No specific concern' && c !== 'Other'
      );
      next.subcategories = profile.preferredHairProducts || [];
    } else if (categorySlug === 'body-care') {
      if (profile.bodySkinType && profile.bodySkinType !== 'Not sure') {
        next.suitableTypes = [profile.bodySkinType];
      }
      next.concerns = (profile.bodyConcerns || []).filter(
        (c) => c !== 'No specific concern' && c !== 'Other'
      );
      next.subcategories = profile.preferredBodyProducts || [];
    }

    applyNewFilters(next);
  };

  const handleLoadMore = async () => {
    if (isLoadingMore || !hasMore) return;
    const nextPage = page + 1;
    setIsLoadingMore(true);
    try {
      const res = await fetchAuthenticatedProducts({
        category: categorySlug,
        ...filters,
        page: nextPage,
        limit: PAGE_LIMIT,
      });
      setProducts((prev) => [...prev, ...(res.products || [])]);
      setPage(nextPage);
      setTotal(res.pagination?.total || total);
      setHasMore(Boolean(res.pagination?.hasMore));
    } catch (err) {
      setError(err?.message || 'Unable to load more products.');
    } finally {
      setIsLoadingMore(false);
    }
  };

  const activeChips = [];
  filters.categories.forEach((v) =>
    activeChips.push({
      key: `cat-${v}`,
      label: `Category: ${v}`,
      onRemove: () => handleToggleMulti('categories', v),
    })
  );
  filters.brands.forEach((v) =>
    activeChips.push({
      key: `brand-${v}`,
      label: `Brand: ${v}`,
      onRemove: () => handleToggleMulti('brands', v),
    })
  );
  filters.subcategories.forEach((v) =>
    activeChips.push({
      key: `sub-${v}`,
      label: `Type: ${v}`,
      onRemove: () => handleToggleMulti('subcategories', v),
    })
  );
  filters.suitableTypes.forEach((v) =>
    activeChips.push({
      key: `suit-${v}`,
      label: `Suitable: ${v}`,
      onRemove: () => handleToggleMulti('suitableTypes', v),
    })
  );
  filters.concerns.forEach((v) =>
    activeChips.push({
      key: `con-${v}`,
      label: `Concern: ${v}`,
      onRemove: () => handleToggleMulti('concerns', v),
    })
  );
  if (filters.gender && filters.gender !== 'all') {
    activeChips.push({
      key: 'gender',
      label: `Gender: ${filters.gender}`,
      onRemove: () => handleUpdateFilter('gender', 'all'),
    });
  }
  if (filters.minPrice !== '') {
    activeChips.push({
      key: 'minPrice',
      label: `Min ₹${filters.minPrice}`,
      onRemove: () => handleUpdateFilter('minPrice', ''),
    });
  }
  if (filters.maxPrice !== '') {
    activeChips.push({
      key: 'maxPrice',
      label: `Max ₹${filters.maxPrice}`,
      onRemove: () => handleUpdateFilter('maxPrice', ''),
    });
  }
  if (filters.search.trim()) {
    activeChips.push({
      key: 'search',
      label: `Search: "${filters.search.trim()}"`,
      onRemove: () => handleUpdateFilter('search', ''),
    });
  }

  return (
    <UserLayout profileCompleted={Boolean(profile?.profileCompleted)}>
      <div className="container user-products-container">
        <div className="user-products-header">
          <div>
            <Link to="/dashboard" className="catalogue-breadcrumb">
              &larr; Back to Home
            </Link>
            <h1 className="user-products-title">{headerInfo.title}</h1>
            <p className="user-products-subtitle">{headerInfo.subtitle}</p>
          </div>
        </div>

        <div className="user-products-mobile-filter-bar">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setIsMobileFiltersOpen((prev) => !prev)}
            aria-expanded={isMobileFiltersOpen}
          >
            {isMobileFiltersOpen ? 'Hide Filters' : 'Show Filters'}
          </button>
          <span className="products-total-label">{total} matching products</span>
        </div>

        <div className="user-products-layout">
          <ProductFilters
            categorySlug={categorySlug}
            filterMetadata={filterMetadata}
            filters={filters}
            onToggleMulti={handleToggleMulti}
            onUpdateFilter={handleUpdateFilter}
            onClearAll={handleClearAll}
            onApplyProfile={handleApplyProfile}
            profilePrompt={profilePrompt}
            isOpenMobile={isMobileFiltersOpen}
          />

          <div className="products-results-col">
            <ProductSearch
              searchValue={filters.search}
              sortValue={filters.sort}
              totalCount={total}
              shownCount={products.length}
              onSearchChange={(val) => handleUpdateFilter('search', val)}
              onSortChange={(val) => handleUpdateFilter('sort', val)}
            />

            {activeChips.length > 0 && (
              <div className="active-filters-bar" aria-label="Active filters">
                {activeChips.map((chip) => (
                  <button
                    key={chip.key}
                    type="button"
                    className="active-filter-chip"
                    onClick={chip.onRemove}
                  >
                    <span>{chip.label}</span>
                    <span aria-hidden="true">&times;</span>
                  </button>
                ))}
                <button type="button" className="filters-clear-link" onClick={handleClearAll}>
                  Clear All Filters
                </button>
              </div>
            )}

            {error && (
              <div className="auth-alert auth-alert-error" role="alert">
                <span>{error}</span>
              </div>
            )}

            {isLoading ? (
              <div className="user-loading-box" role="status">
                <div className="catalogue-spinner" aria-hidden="true" />
                <p>Loading matching products...</p>
              </div>
            ) : products.length === 0 ? (
              <div className="user-empty-box">
                <h3>No matching products found</h3>
                <p>
                  Try removing some filters, clearing your search, or adjusting your budget range.
                </p>
                <button type="button" className="btn btn-primary" onClick={handleClearAll}>
                  Clear All Filters
                </button>
              </div>
            ) : (
              <>
                <div className="auth-products-grid">
                  {products.map((product) => (
                    <AuthenticatedProductCard key={product.productId} product={product} />
                  ))}
                </div>

                {hasMore && (
                  <div className="catalogue-pagination">
                    <p className="catalogue-count-note">
                      Showing {products.length} of {total} products
                    </p>
                    <button
                      type="button"
                      className="btn btn-secondary catalogue-load-more-btn"
                      onClick={handleLoadMore}
                      disabled={isLoadingMore}
                    >
                      {isLoadingMore ? 'Loading...' : 'Load More'}
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </UserLayout>
  );
}
