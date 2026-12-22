import React from 'react';

const SORT_OPTIONS = [
  { value: 'default', label: 'Sort: Default' },
  { value: 'name_asc', label: 'Product name: A to Z' },
  { value: 'name_desc', label: 'Product name: Z to A' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
];

export default function ProductSearch({
  searchValue,
  sortValue,
  totalCount,
  shownCount,
  onSearchChange,
  onSortChange,
}) {
  return (
    <div className="products-toolbar">
      <div className="products-toolbar-search">
        <label htmlFor="catalogue-search-input" className="sr-only">
          Search products by name, brand, category, subcategory, concern, or suitable type
        </label>
        <input
          id="catalogue-search-input"
          type="search"
          className="products-toolbar-search-input"
          placeholder="Search by product name, brand, concern, skin/hair type..."
          value={searchValue}
          onChange={(e) => onSearchChange(e.target.value)}
        />
      </div>

      <div className="products-toolbar-right">
        <span className="products-total-label">
          Showing {shownCount} of {totalCount} products
        </span>

        <label htmlFor="catalogue-sort-select" className="sr-only">
          Sort products
        </label>
        <select
          id="catalogue-sort-select"
          className="products-sort-select"
          value={sortValue}
          onChange={(e) => onSortChange(e.target.value)}
        >
          {SORT_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
