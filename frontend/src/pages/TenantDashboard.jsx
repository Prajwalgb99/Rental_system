// frontend/src/pages/TenantDashboard.jsx
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Home, Clock, CheckCircle2, XCircle, Star, Loader2,
  MapPin, Trash2, ArrowRight, MessageSquare
} from 'lucide-react';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import BookingStatusBadge from '../components/BookingStatusBadge';
import { StarInput } from '../components/StarRating';
import LoadingSpinner from '../components/LoadingSpinner';
import toast from 'react-hot-toast';

const TABS = [
  { key: 'all', label: 'All Bookings' },
  { key: 'pending', label: 'Pending' },
  { key: 'approved', label: 'Approved' },
  { key: 'rejected', label: 'Rejected' },
];

export default function TenantDashboard() {
  const { user } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('all');
  const [cancelLoading, setCancelLoading] = useState(null);
  const [reviewModal, setReviewModal] = useState(null); // { propertyId, propertyTitle }
  const [reviewForm, setReviewForm] = useState({ rating: 0, comment: '' });
  const [reviewLoading, setReviewLoading] = useState(false);
  const [reviewedIds, setReviewedIds] = useState(new Set());

  useEffect(() => {
    const fetchBookings = async () => {
      setLoading(true);
      try {
        const { data } = await api.get('/api/bookings/my-bookings');
        setBookings(data.data);
        // Check which approved bookings are already reviewed
        const approved = data.data.filter((b) => b.status === 'approved');
        const reviewChecks = await Promise.all(
          approved.map((b) =>
            api.get(`/api/reviews/can-review/${b.propertyId?._id}`).catch(() => ({ data: { hasReviewed: false } }))
          )
        );
        const reviewed = new Set();
        approved.forEach((b, i) => {
          if (reviewChecks[i].data?.hasReviewed) {
            reviewed.add(b.propertyId?._id);
          }
        });
        setReviewedIds(reviewed);
      } catch {
        toast.error('Failed to load bookings');
      } finally {
        setLoading(false);
      }
    };
    fetchBookings();
  }, []);

  const handleCancel = async (bookingId) => {
    setCancelLoading(bookingId);
    try {
      await api.delete(`/api/bookings/${bookingId}`);
      setBookings((b) => b.filter((bk) => bk._id !== bookingId));
      toast.success('Booking cancelled');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Cancel failed');
    } finally {
      setCancelLoading(null);
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!reviewForm.rating) { toast.error('Please select a rating'); return; }
    setReviewLoading(true);
    try {
      await api.post(`/api/reviews/property/${reviewModal.propertyId}`, reviewForm);
      setReviewedIds((s) => new Set([...s, reviewModal.propertyId]));
      setReviewModal(null);
      setReviewForm({ rating: 0, comment: '' });
      toast.success('Review submitted!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Review failed');
    } finally {
      setReviewLoading(false);
    }
  };

  const filtered = tab === 'all' ? bookings : bookings.filter((b) => b.status === tab);

  const stats = {
    total: bookings.length,
    pending: bookings.filter((b) => b.status === 'pending').length,
    approved: bookings.filter((b) => b.status === 'approved').length,
    rejected: bookings.filter((b) => b.status === 'rejected').length,
  };

  return (
    <div className="page-container animate-fade-in">
      <div className="mb-8">
        <h1 className="section-title">My Bookings</h1>
        <p className="text-slate-400 mt-1">Track all your rental requests, {user?.name}</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        {[
          { label: 'Total Requests', value: stats.total, icon: Home, color: 'text-brand-400' },
          { label: 'Pending', value: stats.pending, icon: Clock, color: 'text-amber-400' },
          { label: 'Approved', value: stats.approved, icon: CheckCircle2, color: 'text-emerald-400' },
          { label: 'Rejected', value: stats.rejected, icon: XCircle, color: 'text-red-400' },
        ].map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="card p-5">
            <Icon size={20} className={`${color} mb-3`} />
            <div className="text-2xl font-bold text-slate-100">{value}</div>
            <div className="text-slate-500 text-sm mt-0.5">{label}</div>
          </div>
        ))}
      </div>

      {/* Filter tabs */}
      <div className="flex gap-1 p-1 bg-slate-900 rounded-xl border border-slate-800 mb-6 w-fit overflow-x-auto">
        {TABS.map(({ key, label }) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all whitespace-nowrap
              ${tab === key
                ? 'bg-brand-500 text-white shadow-lg shadow-brand-500/20'
                : 'text-slate-400 hover:text-slate-200'
              }`}
          >
            {label}
            {key !== 'all' && stats[key] > 0 && (
              <span className={`ml-1.5 px-1.5 py-0.5 rounded-full text-xs
                ${tab === key ? 'bg-white/20' : 'bg-slate-700 text-slate-300'}`}>
                {stats[key]}
              </span>
            )}
          </button>
        ))}
      </div>

      {loading ? <LoadingSpinner /> : filtered.length === 0 ? (
        <div className="card p-12 text-center">
          <Home size={40} className="mx-auto text-slate-600 mb-3" />
          <h3 className="text-slate-300 font-semibold mb-2">
            {tab === 'all' ? 'No bookings yet' : `No ${tab} bookings`}
          </h3>
          {tab === 'all' && (
            <>
              <p className="text-slate-500 text-sm mb-4">Start browsing properties and send a request!</p>
              <Link to="/" className="btn-primary inline-flex items-center gap-2">
                Browse Properties <ArrowRight size={16} />
              </Link>
            </>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((booking) => {
            const propertyId = booking.propertyId?._id || booking.propertyId;
            const hasReviewed = reviewedIds.has(propertyId);
            return (
              <div key={booking._id} className="card p-5">
                <div className="flex gap-4">
                  {/* Property image */}
                  <div className="w-20 h-16 rounded-lg overflow-hidden bg-slate-800 flex-shrink-0">
                    <img
                      src={booking.propertyId?.images?.[0] || 'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=200&q=70'}
                      alt=""
                      className="w-full h-full object-cover"
                    />
                  </div>
                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2 flex-wrap">
                      <div>
                        <Link
                          to={`/properties/${propertyId}`}
                          className="font-semibold text-slate-100 hover:text-brand-400 transition-colors"
                        >
                          {booking.propertyId?.title || 'Property'}
                        </Link>
                        <div className="flex items-center gap-1.5 text-slate-400 text-sm mt-0.5">
                          <MapPin size={12} className="text-brand-400" />
                          {booking.propertyId?.location}
                        </div>
                      </div>
                      <BookingStatusBadge status={booking.status} />
                    </div>

                    <div className="flex items-center justify-between mt-3 flex-wrap gap-2">
                      <div className="text-slate-500 text-xs">
                        Requested {new Date(booking.createdAt).toLocaleDateString('en-IN', {
                          day: 'numeric', month: 'short', year: 'numeric'
                        })}
                        {booking.ownerId && (
                          <span className="ml-2">· Owner: <span className="text-slate-400">{booking.ownerId.name}</span></span>
                        )}
                      </div>

                      {/* Status-specific actions */}
                      <div className="flex gap-2">
                        {booking.status === 'pending' && (
                          <button
                            onClick={() => handleCancel(booking._id)}
                            disabled={cancelLoading === booking._id}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-500/10 text-red-400 
                                       hover:bg-red-500/20 border border-red-500/20 text-xs font-medium transition-all"
                          >
                            {cancelLoading === booking._id
                              ? <Loader2 size={12} className="animate-spin" />
                              : <Trash2 size={12} />
                            }
                            Cancel
                          </button>
                        )}

                        {booking.status === 'approved' && !hasReviewed && (
                          <button
                            onClick={() => setReviewModal({ propertyId, propertyTitle: booking.propertyId?.title })}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/10 text-amber-400 
                                       hover:bg-amber-500/20 border border-amber-500/20 text-xs font-medium transition-all"
                          >
                            <Star size={12} /> Write Review
                          </button>
                        )}

                        {booking.status === 'approved' && hasReviewed && (
                          <span className="flex items-center gap-1 text-slate-500 text-xs">
                            <CheckCircle2 size={12} className="text-emerald-500" /> Reviewed
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Status messages */}
                    {booking.status === 'approved' && (
                      <div className="mt-2 px-3 py-1.5 bg-emerald-500/10 border border-emerald-500/20 rounded-lg text-emerald-400 text-xs">
                        🎉 Your booking is approved! Contact the owner to arrange details.
                      </div>
                    )}
                    {booking.status === 'rejected' && (
                      <div className="mt-2 px-3 py-1.5 bg-red-500/10 border border-red-500/20 rounded-lg text-red-400 text-xs">
                        This booking request was not accepted. Try a different property!
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Review Modal */}
      {reviewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="card p-6 w-full max-w-md animate-slide-up">
            <h3 className="text-xl font-display font-semibold text-slate-100 mb-1">Write a Review</h3>
            <p className="text-slate-400 text-sm mb-5">{reviewModal.propertyTitle}</p>
            <form onSubmit={handleReviewSubmit} className="space-y-4">
              <div className="form-group">
                <label className="form-label">Your Rating</label>
                <StarInput
                  value={reviewForm.rating}
                  onChange={(r) => setReviewForm((f) => ({ ...f, rating: r }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label flex items-center gap-1.5">
                  <MessageSquare size={13} /> Your Review
                </label>
                <textarea
                  rows={4}
                  placeholder="Share your experience with this property..."
                  value={reviewForm.comment}
                  onChange={(e) => setReviewForm((f) => ({ ...f, comment: e.target.value }))}
                  className="w-full resize-none"
                  minLength={10}
                  required
                />
              </div>
              <div className="flex gap-2">
                <button type="submit" disabled={reviewLoading} className="btn-primary flex-1 flex items-center justify-center gap-2">
                  {reviewLoading ? <Loader2 size={16} className="animate-spin" /> : <Star size={16} />}
                  Submit Review
                </button>
                <button
                  type="button"
                  onClick={() => { setReviewModal(null); setReviewForm({ rating: 0, comment: '' }); }}
                  className="btn-secondary"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
