// frontend/src/components/PropertyCard.jsx
import { Link } from 'react-router-dom';
import { MapPin, BedDouble, Bath, Star, IndianRupee } from 'lucide-react';

export default function PropertyCard({ property }) {
  const {
    _id, title, rent, location, images, availability,
    bedrooms, bathrooms, propertyType, averageRating, reviewCount,
  } = property;

  const imageUrl = images?.[0] || 'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=600&q=80';

  return (
    <Link to={`/properties/${_id}`} className="card group block hover:shadow-2xl hover:shadow-black/20 hover:-translate-y-1 transition-all duration-300">
      {/* Image */}
      <div className="relative h-48 overflow-hidden bg-slate-800">
        <img
          src={imageUrl}
          alt={title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          loading="lazy"
        />
        <div className="absolute top-3 left-3">
          <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
            availability
              ? 'bg-emerald-500/90 text-white'
              : 'bg-slate-700/90 text-slate-300'
          }`}>
            {availability ? 'Available' : 'Unavailable'}
          </span>
        </div>
        <div className="absolute top-3 right-3">
          <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-slate-900/80 text-slate-300 capitalize border border-slate-700/50">
            {propertyType}
          </span>
        </div>
        {/* Gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-900/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
      </div>

      {/* Content */}
      <div className="p-4">
        <h3 className="font-display text-lg font-semibold text-slate-100 line-clamp-1 group-hover:text-brand-300 transition-colors">
          {title}
        </h3>
        <div className="flex items-center gap-1.5 mt-1 text-slate-400 text-sm">
          <MapPin size={13} className="text-brand-400 flex-shrink-0" />
          <span className="line-clamp-1">{location}</span>
        </div>

        {/* Stats row */}
        <div className="flex items-center gap-4 mt-3 text-slate-400 text-sm">
          <span className="flex items-center gap-1">
            <BedDouble size={13} />
            {bedrooms || 1} bed{bedrooms !== 1 ? 's' : ''}
          </span>
          <span className="flex items-center gap-1">
            <Bath size={13} />
            {bathrooms || 1} bath{bathrooms !== 1 ? 's' : ''}
          </span>
          {reviewCount > 0 && (
            <span className="flex items-center gap-1 ml-auto">
              <Star size={12} className="star-filled" />
              <span className="text-slate-300 font-medium">{averageRating}</span>
              <span className="text-slate-500">({reviewCount})</span>
            </span>
          )}
        </div>

        {/* Price */}
        <div className="mt-3 pt-3 border-t border-slate-800 flex items-center justify-between">
          <div className="flex items-baseline gap-0.5">
            <span className="text-xl font-bold text-slate-100">
              ₹{rent?.toLocaleString('en-IN')}
            </span>
            <span className="text-slate-500 text-sm">/mo</span>
          </div>
          <span className="text-brand-400 text-sm font-medium group-hover:translate-x-1 transition-transform">
            View details →
          </span>
        </div>
      </div>
    </Link>
  );
}
