import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';

const GENDER_OPTIONS = [
  { value: 'all', label: 'All Genders' },
  { value: 'male', label: 'Male (includes Unisex)' },
  { value: 'female', label: 'Female (includes Unisex)' },
  { value: 'unisex', label: 'Unisex Only' },
];

export default function ProductFilters({
  categorySlug,
  filterMetadata,
  filters,
  onToggleMulti,
  onUpdateFilter,
  onClearAll,
  onApplyProfile,
  profilePrompt,
  isOpenMobile,
}) {
  const [brandSearch, setBrandSearch] = useState('');

  const minDbPrice = Math.floor(filterMetadata?.priceRange?.min ?? 0);
  const maxDbPrice = Math.ceil(filterMetadata?.priceRange?.max ?? 2000);

  const visibleBrands = useMemo(() => {
    const all = filterMetadata?.brands || [];
    const q = brandSearch.trim().toLowerCase();
    if (!q) return all;
    return all.filter((b) => b.toLowerCase().includes(q));
  }, [filterMetadata?.brands, brandSearch]);

  const suitableLabel =
    categorySlug === 'face-care'
      ? 'Skin Type'
      : categorySlug === 'hair-care'
      ? 'Hair & Scalp Type'
      : categorySlug === 'body-care'
      ? 'Body Skin Type'
      : 'Suitable Type';

  const concernsLabel =
    categorySlug === 'face-care'
      ? 'Skin Concerns'
      : categorySlug === 'hair-care'
      ? 'Hair Concerns'
      : categorySlug === 'body-care'
      ? 'Body Care Concerns'
      : 'Concerns';

  return (
    <aside
      className={`filters-sidebar ${isOpenMobile ? 'is-open-mobile' : ''}`}
      aria-label="Product filters"
    >
      <div className="filters-top-actions">
        <div className="filters-header-row">
          <h2 className="filters-heading">Filters</h2>
          <button type="button" className="filters-clear-link" onClick={onClearAll}>
            Clear All Filters
          </button>
        </div>

        <button
          type="button"
          className="btn btn-primary filters-apply-profile-btn"
          onClick={onApplyProfile}
        >
          Apply My Profile
        </button>

        {profilePrompt && (
          <div className="filters-profile-prompt" role="status">
            <span>{profilePrompt}</span>
            <Link to="/dashboard/profile/edit">Complete Profile</Link>
          </div>
        )}
      </div>

      {/* Category Filter on All Products */}
      {categorySlug === 'all' && (
        <div className="filter-group">
          <h3 className="filter-group-title">Category</h3>
          <div className="filter-options-scroll">
            {(filterMetadata?.categories || ['Face Care', 'Hair Care', 'Body Care']).map((cat) => (
              <label key={cat} className="filter-check-label">
                <input
                  type="checkbox"
                  checked={filters.categories.includes(cat)}
                  onChange={() => onToggleMulti('categories', cat)}
                />
                <span>{cat}</span>
              </label>
            ))}
          </div>
        </div>
      )}

      {/* Price Filter */}
      <div className="filter-group">
        <h3 className="filter-group-title">Price (₹)</h3>
        <div className="filter-price-inputs">
          <input
            type="number"
            min={minDbPrice}
            max={maxDbPrice}
            aria-label="Minimum price"
            placeholder={`Min ₹${minDbPrice}`}
            className="filter-price-input"
            value={filters.minPrice}
            onChange={(e) => onUpdateFilter('minPrice', e.target.value)}
          />
          <input
            type="number"
            min={minDbPrice}
            max={maxDbPrice}
            aria-label="Maximum price"
            placeholder={`Max ₹${maxDbPrice}`}
            className="filter-price-input"
            value={filters.maxPrice}
            onChange={(e) => onUpdateFilter('maxPrice', e.target.value)}
          />
        </div>
        <input
          type="range"
          min={minDbPrice}
          max={maxDbPrice}
          step="10"
          aria-label="Maximum price slider"
          className="filter-range-slider"
          value={filters.maxPrice === '' ? maxDbPrice : Number(filters.maxPrice)}
          onChange={(e) => onUpdateFilter('maxPrice', e.target.value)}
        />
      </div>

      {/* Subcategory / Product Type */}
      <div className="filter-group">
        <h3 className="filter-group-title">Product Type</h3>
        <div className="filter-options-scroll">
          {(filterMetadata?.subcategories || []).map((sub) => (
            <label key={sub} className="filter-check-label">
              <input
                type="checkbox"
                checked={filters.subcategories.includes(sub)}
                onChange={() => onToggleMulti('subcategories', sub)}
              />
              <span>{sub}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Suitable Type */}
      <div className="filter-group">
        <h3 className="filter-group-title">{suitableLabel}</h3>
        <div className="filter-options-scroll">
          {(filterMetadata?.suitableTypes || []).map((type) => (
            <label key={type} className="filter-check-label">
              <input
                type="checkbox"
                checked={filters.suitableTypes.includes(type)}
                onChange={() => onToggleMulti('suitableTypes', type)}
              />
              <span>{type}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Concerns */}
      <div className="filter-group">
        <h3 className="filter-group-title">{concernsLabel}</h3>
        <div className="filter-options-scroll">
          {(filterMetadata?.concerns || []).map((concern) => (
            <label key={concern} className="filter-check-label">
              <input
                type="checkbox"
                checked={filters.concerns.includes(concern)}
                onChange={() => onToggleMulti('concerns', concern)}
              />
              <span>{concern}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Brands */}
      <div className="filter-group">
        <h3 className="filter-group-title">Brands</h3>
        <input
          type="search"
          className="filter-brand-search"
          placeholder="Search brands..."
          aria-label="Search brands"
          value={brandSearch}
          onChange={(e) => setBrandSearch(e.target.value)}
        />
        <div className="filter-options-scroll">
          {visibleBrands.map((brand) => (
            <label key={brand} className="filter-check-label">
              <input
                type="checkbox"
                checked={filters.brands.includes(brand)}
                onChange={() => onToggleMulti('brands', brand)}
              />
              <span>{brand}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Gender */}
      <div className="filter-group">
        <h3 className="filter-group-title">Gender</h3>
        <div className="filter-options-scroll">
          {GENDER_OPTIONS.map((opt) => (
            <label key={opt.value} className="filter-check-label">
              <input
                type="radio"
                name="product-gender-filter"
                checked={filters.gender === opt.value}
                onChange={() => onUpdateFilter('gender', opt.value)}
              />
              <span>{opt.label}</span>
            </label>
          ))}
        </div>
      </div>
    </aside>
  );
}
