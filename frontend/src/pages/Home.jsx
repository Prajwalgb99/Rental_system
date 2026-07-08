// frontend/src/pages/Home.jsx
import { useState, useEffect, useCallback } from 'react';
import { Search, SlidersHorizontal, X, MapPin, Building2 } from 'lucide-react';
import api from '../utils/api';
import PropertyCard from '../components/PropertyCard';
import Pagination from '../components/Pagination';
import LoadingSpinner from '../components/LoadingSpinner';

const PROPERTY_TYPES = ['apartment', 'house', 'villa', 'studio', 'commercial'];
const SORT_OPTIONS = [
  { value: '-createdAt', label: 'Newest' },
  { value: 'createdAt', label: 'Oldest' },
  { value: 'rent', label: 'Price: Low to High' },
  { value: '-rent', label: 'Price: High to Low' },
  { value: '-averageRating', label: 'Top Rated' },
];

export default function Home() {
  const [properties, setProperties] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [showFilters, setShowFilters] = useState(false);

  const [filters, setFilters] = useState({
    location: '',
    minRent: '',
    maxRent: '',
    propertyType: '',
    bedrooms: '',
    sort: '-createdAt',
    availability: '',
  });
  const [appliedFilters, setAppliedFilters] = useState({});
  const [page, setPage] = useState(1);

  const fetchProperties = useCallback(async (currentPage, currentFilters) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: currentPage, limit: 9 });
      Object.entries(currentFilters).forEach(([k, v]) => {
        if (v !== '') params.append(k, v);
      });

      const { data } = await api.get(`/api/properties?${params}`);
      setProperties(data.data);
      setPagination(data.pagination);
    } catch {
      setProperties([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProperties(page, appliedFilters);
  }, [page, appliedFilters, fetchProperties]);

  const applyFilters = () => {
    setAppliedFilters({ ...filters });
    setPage(1);
    setShowFilters(false);
  };

  const clearFilters = () => {
    const empty = { location: '', minRent: '', maxRent: '', propertyType: '', bedrooms: '', sort: '-createdAt', availability: '' };
    setFilters(empty);
    setAppliedFilters({});
    setPage(1);
    setShowFilters(false);
  };

  const filterValues = { ...appliedFilters };
  delete filterValues.sort;
  const activeFilterCount = Object.values(filterValues).filter((v) => v !== '' && v !== undefined).length;
  const hasActiveFilters = activeFilterCount > 0;

  return (
    <div className="page-container animate-fade-in">
      {/* Hero section */}
      <div className="text-center mb-12 pt-4">
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-brand-500/10 border border-brand-500/20 text-brand-400 text-sm font-medium mb-4">
          <Building2 size={14} />
          {pagination.total} properties listed
        </div>
        <h1 className="text-5xl font-display font-bold text-slate-50 mb-4 leading-tight">
          Find Your Perfect
          <span className="text-brand-400"> Home</span>
        </h1>
        <p className="text-slate-400 text-lg max-w-xl mx-auto">
          Browse curated properties from trusted owners across the country.
        </p>
      </div>

      {/* Search & Filter Bar */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <MapPin size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            placeholder="Search by location..."
            value={filters.location}
            onChange={(e) => setFilters((f) => ({ ...f, location: e.target.value }))}
            onKeyDown={(e) => e.key === 'Enter' && applyFilters()}
            className="w-full pl-10"
          />
        </div>
        <button onClick={applyFilters} className="btn-primary flex items-center gap-2">
          <Search size={16} />
          Search
        </button>
        <select
          value={filters.sort}
          onChange={(e) => setFilters((f) => ({ ...f, sort: e.target.value }))}
          className="form-select bg-slate-900 border border-slate-700 text-slate-100"
        >
          {SORT_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>{option.label}</option>
          ))}
        </select>
        <button
          onClick={() => setShowFilters(!showFilters)}
          className={`btn-secondary flex items-center gap-2 ${hasActiveFilters ? 'border-brand-500 text-brand-400' : ''}`}
        >
          <SlidersHorizontal size={16} />
          Filters
          {hasActiveFilters && (
            <span className="w-5 h-5 bg-brand-500 rounded-full text-white text-xs flex items-center justify-center">
              {activeFilterCount}
            </span>
          )}
        </button>
        {hasActiveFilters && (
          <button onClick={clearFilters} className="btn-secondary flex items-center gap-2 text-red-400">
            <X size={16} />
            Clear
          </button>
        )}
      </div>

      {/* Advanced filters panel */}
      {showFilters && (
        <div className="card p-5 mb-6 animate-slide-up">
          <h3 className="text-sm font-semibold text-slate-300 mb-4">Advanced Filters</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            <div className="form-group">
              <label className="form-label">Min Rent (₹/mo)</label>
              <input
                type="number"
                placeholder="0"
                value={filters.minRent}
                onChange={(e) => setFilters((f) => ({ ...f, minRent: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Max Rent (₹/mo)</label>
              <input
                type="number"
                placeholder="Any"
                value={filters.maxRent}
                onChange={(e) => setFilters((f) => ({ ...f, maxRent: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Bedrooms</label>
              <select
                value={filters.bedrooms}
                onChange={(e) => setFilters((f) => ({ ...f, bedrooms: e.target.value }))}
                className="w-full"
              >
                <option value="">Any</option>
                <option value="1">1</option>
                <option value="2">2</option>
                <option value="3">3</option>
                <option value="4">4+</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Property Type</label>
              <select
                value={filters.propertyType}
                onChange={(e) => setFilters((f) => ({ ...f, propertyType: e.target.value }))}
                className="capitalize"
              >
                <option value="">All types</option>
                {PROPERTY_TYPES.map((t) => (
                  <option key={t} value={t} className="capitalize">{t}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Availability</label>
              <select
                value={filters.availability}
                onChange={(e) => setFilters((f) => ({ ...f, availability: e.target.value }))}
              >
                <option value="">All</option>
                <option value="true">Available only</option>
                <option value="false">Unavailable</option>
              </select>
            </div>
          </div>
          <div className="flex gap-3 mt-4">
            <button onClick={applyFilters} className="btn-primary">Apply Filters</button>
            <button onClick={clearFilters} className="btn-secondary">Reset</button>
          </div>
        </div>
      )}

      {/* Results */}
      {loading ? (
        <LoadingSpinner text="Loading properties..." />
      ) : properties.length === 0 ? (
        <div className="text-center py-20 animate-fade-in">
          <div className="text-6xl mb-4">🏘️</div>
          <h3 className="text-xl font-display font-semibold text-slate-300 mb-2">No properties found</h3>
          <p className="text-slate-500">Try adjusting your filters or search in a different location.</p>
          {hasActiveFilters && (
            <button onClick={clearFilters} className="btn-outline mt-4">Clear all filters</button>
          )}
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between mb-4">
            <p className="text-slate-400 text-sm">
              Showing <span className="text-slate-200 font-medium">{properties.length}</span> of{' '}
              <span className="text-slate-200 font-medium">{pagination.total}</span> properties
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 animate-fade-in">
            {properties.map((p) => (
              <PropertyCard key={p._id} property={p} />
            ))}
          </div>
          <Pagination
            page={pagination.page}
            pages={pagination.pages}
            onPageChange={setPage}
          />
        </>
      )}
    </div>
  );
}
