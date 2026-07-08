// frontend/src/pages/TenantDashboard.jsx
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Home, Clock, CheckCircle2, XCircle, Star, Loader2,
  MapPin, Trash2, ArrowRight, MessageSquare, FileText
} from 'lucide-react';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { jsPDF } from 'jspdf';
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

  const generateLeasePDF = (booking) => {
    const doc = new jsPDF();
    const property = booking.propertyId || {};
    const owner = booking.ownerId || {};
    const tenant = user || {};

    // 1. Header Banner
    doc.setFillColor(15, 23, 42); // bg-slate-900 (primary theme color)
    doc.rect(0, 0, 210, 40, 'F');

    // Logo & Header text
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(22);
    doc.text('NestQuest', 15, 25);
    
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text('LEASE AGREEMENT SUMMARY', 145, 25);

    // 2. Document Meta Info
    doc.setTextColor(51, 65, 85); // slate-700
    doc.setFontSize(9);
    doc.text(`Document ID: NQ-LEASE-${booking._id.substring(0, 8).toUpperCase()}`, 15, 55);
    doc.text(`Date of Approval: ${new Date(booking.updatedAt || booking.createdAt).toLocaleDateString('en-IN')}`, 15, 60);

    // Draw solid divider line
    doc.setDrawColor(226, 232, 240); // slate-200
    doc.line(15, 66, 195, 66);

    // 3. Section: Parties to Agreement
    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('1. PARTIES TO AGREEMENT', 15, 75);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139); // slate-500
    doc.text('LANDLORD (OWNER)', 15, 83);
    doc.text('TENANT', 110, 83);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(15, 23, 42);
    doc.setFontSize(10);
    doc.text(`Name: ${owner.name || 'N/A'}`, 15, 90);
    doc.text(`Email: ${owner.email || 'N/A'}`, 15, 95);

    doc.text(`Name: ${tenant.name || 'N/A'}`, 110, 90);
    doc.text(`Email: ${tenant.email || 'N/A'}`, 110, 95);

    // Draw divider line
    doc.line(15, 102, 195, 102);

    // 4. Section: Property Details
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('2. PROPERTY DESCRIPTION', 15, 111);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text(`Title: ${property.title || 'N/A'}`, 15, 119);
    doc.text(`Location: ${property.location || 'N/A'}`, 15, 124);
    doc.text(`Beds/Baths: ${property.bedrooms || 1} BHK`, 15, 129);

    // Draw divider line
    doc.line(15, 136, 195, 136);

    // 5. Section: Tenancy Terms & Financials
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('3. LEASE TERMS & FINANCIALS', 15, 145);

    // Draw table background box
    doc.setFillColor(248, 250, 252); // slate-50
    doc.rect(15, 150, 180, 30, 'F');
    doc.setDrawColor(241, 245, 249); // slate-100
    doc.rect(15, 150, 180, 30, 'S');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139);
    doc.text('MONTHLY RENT', 20, 158);
    doc.text('MOVE-IN DATE', 80, 158);
    doc.text('LEASE DURATION', 140, 158);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(249, 115, 22); // orange-500
    doc.text(`INR ${property.rent?.toLocaleString('en-IN') || 0}/mo`, 20, 168);
    
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(15, 23, 42);
    doc.text(booking.moveInDate ? new Date(booking.moveInDate).toLocaleDateString('en-IN') : 'N/A', 80, 168);
    doc.text(`${booking.duration || 12} Months`, 140, 168);

    // Draw divider line
    doc.setDrawColor(226, 232, 240);
    doc.line(15, 190, 195, 190);

    // 6. Section: Standard Disclaimers & Rules
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('4. STANDARD RULES & MEMORANDUM', 15, 199);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139);
    doc.text('1. Rent payment is due in full on or before the 1st of each calendar month.', 15, 207);
    doc.text('2. The tenant shall maintain the premises in clean, sanitary and good condition.', 15, 212);
    doc.text('3. Any alterations or structural changes to the property are strictly prohibited without owner consent.', 15, 217);
    doc.text('4. This lease summary serves as an official confirmation of booking approval on the NestQuest Portal.', 15, 222);

    // 7. Signatures section
    doc.setDrawColor(203, 213, 225); // slate-300
    doc.line(25, 255, 85, 255);
    doc.line(125, 255, 185, 255);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text('Landlord / Owner Signature', 37, 261);
    doc.text('Tenant Signature', 145, 261);

    // 8. Seal/Stamp Box
    doc.setDrawColor(16, 185, 129); // emerald-500
    doc.rect(87, 240, 36, 14);
    doc.setTextColor(16, 185, 129);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.text('APPROVED', 97, 249);

    // Save PDF
    const filename = `Lease_Summary_${property.title?.replace(/\s+/g, '_') || 'Property'}.pdf`;
    doc.save(filename);
  };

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
                      <div className="text-slate-500 text-xs flex items-center gap-1.5 flex-wrap">
                        <span>
                          Requested {new Date(booking.createdAt).toLocaleDateString('en-IN', {
                            day: 'numeric', month: 'short', year: 'numeric'
                          })}
                        </span>
                        {booking.ownerId && (
                          <>
                            <span>·</span>
                            <span>
                              Owner: <span className="text-slate-400 font-medium">{booking.ownerId.name}</span>
                              {booking.ownerId.email && (
                                <span className="text-slate-500"> ({booking.ownerId.email})</span>
                              )}
                            </span>
                          </>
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
                      <div className="mt-2 px-4 py-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-emerald-400 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div>
                          <p className="font-semibold text-emerald-300">🎉 Your booking is approved!</p>
                          <p className="text-emerald-400/80 mt-0.5">Please contact the owner at <span className="underline font-medium">{booking.ownerId?.email}</span> to finalize the agreement details.</p>
                        </div>
                        <div className="flex gap-2 self-end sm:self-auto flex-wrap">
                          <button
                            onClick={() => generateLeasePDF(booking)}
                            className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-200 hover:bg-slate-700 hover:text-white border border-slate-700 transition-colors text-xs font-semibold text-center flex items-center gap-1.5 animate-pulse-subtle"
                          >
                            <FileText size={12} /> Lease Summary
                          </button>
                          {booking.ownerId?.email && (
                            <a
                              href={`mailto:${booking.ownerId.email}?subject=Booking Approved: ${encodeURIComponent(booking.propertyId?.title || '')}`}
                              className="px-3 py-1.5 rounded-lg bg-emerald-500 text-white hover:bg-emerald-600 transition-colors text-xs font-semibold text-center whitespace-nowrap"
                            >
                              Email Owner
                            </a>
                          )}
                        </div>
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
