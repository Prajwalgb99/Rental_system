// frontend/src/pages/PropertyDetail.jsx
import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  MapPin, BedDouble, Bath, Star, Building2, CheckCircle2, XCircle,
  Calendar, MessageSquare, ArrowLeft, Loader2, Send
} from 'lucide-react';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { StarDisplay, StarInput } from '../components/StarRating';
import BookingStatusBadge from '../components/BookingStatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import toast from 'react-hot-toast';

export default function PropertyDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isTenant, isAuthenticated } = useAuth();

  const [property, setProperty] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [canReviewData, setCanReviewData] = useState(null);
  const [existingBooking, setExistingBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeImage, setActiveImage] = useState(0);

  const [bookingForm, setBookingForm] = useState({ message: '', moveInDate: '', duration: '' });
  const [bookingLoading, setBookingLoading] = useState(false);
  const [showBookingForm, setShowBookingForm] = useState(false);

  const [reviewForm, setReviewForm] = useState({ rating: 0, comment: '' });
  const [reviewLoading, setReviewLoading] = useState(false);
  const [showReviewForm, setShowReviewForm] = useState(false);

  const [chatMessages, setChatMessages] = useState([
    { role: 'ai', text: 'Hi! Ask me anything about this property.' },
  ]);
  const [chatQuestion, setChatQuestion] = useState('');
  const [chatLoading, setChatLoading] = useState(false);

  useEffect(() => {
    if (!id) return;

    const fetchAll = async () => {
      setLoading(true);
      try {
        const [propRes, reviewRes] = await Promise.all([
          api.get(`/api/properties/${id}`),
          api.get(`/api/reviews/property/${id}`),
        ]);
        setProperty(propRes.data.data);
        setReviews(reviewRes.data.data);

        if (isTenant) {
          const [canReviewRes, bookingsRes] = await Promise.all([
            api.get(`/api/reviews/can-review/${id}`).catch(() => ({ data: null })),
            api.get('/api/bookings/my-bookings').catch(() => ({ data: { data: [] } })),
          ]);
          setCanReviewData(canReviewRes.data);
          const myBooking = bookingsRes.data.data.find(
            (b) => b.propertyId?._id === id || b.propertyId === id
          );
          setExistingBooking(myBooking || null);
        }
      } catch {
        toast.error('Property not found');
        navigate('/');
      } finally {
        setLoading(false);
      }
    };
    fetchAll();
  }, [id, isTenant, navigate]);

  const handleBooking = async (e) => {
    e.preventDefault();
    setBookingLoading(true);
    try {
      const { data } = await api.post('/api/bookings', { propertyId: id, ...bookingForm });
      setExistingBooking(data.data);
      setShowBookingForm(false);
      toast.success('Booking request sent successfully!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Booking failed');
    } finally {
      setBookingLoading(false);
    }
  };

  const handleReview = async (e) => {
    e.preventDefault();
    if (!reviewForm.rating) { toast.error('Please select a rating'); return; }
    setReviewLoading(true);
    try {
      const { data } = await api.post(`/api/reviews/property/${id}`, reviewForm);
      setReviews((r) => [data.data, ...r]);
      setCanReviewData((c) => ({ ...c, canReview: false, hasReviewed: true }));
      setShowReviewForm(false);
      setReviewForm({ rating: 0, comment: '' });
      // Update property rating display
      setProperty((p) => ({
        ...p,
        averageRating: data.data.rating,
        reviewCount: reviews.length + 1,
      }));
      toast.success('Review submitted!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Review failed');
    } finally {
      setReviewLoading(false);
    }
  };

  const handleSendQuestion = async (e) => {
    e.preventDefault();
    const question = chatQuestion.trim();
    if (!question) return;
    setChatLoading(true);
    try {
      const { data } = await api.post(`/api/properties/${id}/chat`, { question, history: chatMessages });
      setChatMessages((messages) => [
        ...messages,
        { role: 'user', text: question },
        { role: 'ai', text: data.data.answer },
      ]);
      setChatQuestion('');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Chat failed');
    } finally {
      setChatLoading(false);
    }
  };

  if (loading) return <div className="page-container"><LoadingSpinner text="Loading property..." /></div>;
  if (!property) return null;

  const images = property.images?.length
    ? property.images
    : ['https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=800&q=80'];

  const isOwnerOfProperty = user?._id === property.ownerId?._id ||
    user?._id === property.ownerId;

  return (
    <div className="page-container animate-fade-in">
      {/* Back button */}
      <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-slate-400 hover:text-slate-100 mb-6 transition-colors">
        <ArrowLeft size={18} /> Back to listings
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left: images + info */}
        <div className="lg:col-span-2 space-y-6">
          {/* Image gallery */}
          <div className="card overflow-hidden">
            <div className="aspect-video bg-slate-800 relative">
              <img
                src={images[activeImage]}
                alt={property.title}
                className="w-full h-full object-cover"
              />
              <div className="absolute top-4 left-4 flex gap-2">
                <span className={`px-3 py-1 rounded-full text-sm font-semibold ${
                  property.availability ? 'bg-emerald-500/90 text-white' : 'bg-slate-700/90 text-slate-300'
                }`}>
                  {property.availability ? 'Available' : 'Unavailable'}
                </span>
                <span className="px-3 py-1 rounded-full text-sm font-medium bg-slate-900/80 text-slate-300 capitalize border border-slate-700/50">
                  {property.propertyType}
                </span>
              </div>
            </div>
            {images.length > 1 && (
              <div className="flex gap-2 p-3 overflow-x-auto">
                {images.map((img, i) => (
                  <button
                    key={i}
                    onClick={() => setActiveImage(i)}
                    className={`flex-shrink-0 w-16 h-12 rounded-lg overflow-hidden border-2 transition-all
                      ${i === activeImage ? 'border-brand-500' : 'border-transparent opacity-60 hover:opacity-100'}`}
                  >
                    <img src={img} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Property info */}
          <div className="card p-6">
            <div className="flex items-start justify-between gap-4 flex-wrap">
              <div>
                <h1 className="text-3xl font-display font-bold text-slate-50">{property.title}</h1>
                <div className="flex items-center gap-2 mt-2 text-slate-400">
                  <MapPin size={15} className="text-brand-400" />
                  <span>{property.location}</span>
                </div>
              </div>
              <div className="text-right">
                <div className="text-3xl font-bold text-slate-100">
                  ₹{property.rent?.toLocaleString('en-IN')}
                  <span className="text-slate-500 text-base font-normal">/mo</span>
                </div>
                {property.reviewCount > 0 && (
                  <div className="flex items-center gap-1.5 justify-end mt-1">
                    <StarDisplay rating={property.averageRating} size={14} />
                    <span className="text-slate-400 text-sm">
                      {property.averageRating} ({property.reviewCount} reviews)
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4 my-6 p-4 bg-slate-800/60 rounded-xl border border-slate-700">
              {[
                { label: 'Bedrooms', value: property.bedrooms || 1, icon: BedDouble },
                { label: 'Bathrooms', value: property.bathrooms || 1, icon: Bath },
                { label: 'Type', value: property.propertyType, icon: Building2 },
              ].map(({ label, value, icon: Icon }) => (
                <div key={label} className="flex flex-col items-center gap-1.5 text-center">
                  <Icon size={20} className="text-brand-400" />
                  <span className="text-slate-100 font-semibold capitalize">{value}</span>
                  <span className="text-slate-500 text-xs">{label}</span>
                </div>
              ))}
            </div>

            <div>
              <h3 className="font-semibold text-slate-200 mb-2">Description</h3>
              <p className="text-slate-400 leading-relaxed whitespace-pre-line">{property.description}</p>
            </div>

            <div className="mt-4 pt-4 border-t border-slate-800 flex items-center justify-between flex-wrap gap-4">
              <div>
                <p className="text-slate-500 text-xs font-semibold uppercase tracking-wider">Property Owner</p>
                <p className="text-slate-200 font-semibold text-base mt-0.5">{property.ownerId?.name}</p>
              </div>
              {isAuthenticated ? (
                property.ownerId?.email && (
                  <a
                    href={`mailto:${property.ownerId.email}?subject=Inquiry about ${encodeURIComponent(property.title)}`}
                    className="btn-secondary !py-2 !px-4 text-sm flex items-center gap-2 hover:border-brand-500/50 hover:text-brand-400"
                  >
                    <MessageSquare size={14} /> Contact Owner
                  </a>
                )
              ) : (
                <span className="text-slate-500 text-xs">
                  <Link to="/login" className="text-brand-400 hover:underline">Log in</Link> to contact owner
                </span>
              )}
            </div>
          </div>

          {/* Reviews */}
          <div className="card p-6">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-xl font-display font-semibold text-slate-100">
                Reviews {reviews.length > 0 && `(${reviews.length})`}
              </h2>
              {canReviewData?.canReview && !showReviewForm && (
                <button
                  onClick={() => setShowReviewForm(true)}
                  className="btn-outline flex items-center gap-2 !py-2 text-sm"
                >
                  <Star size={14} /> Write a Review
                </button>
              )}
            </div>

            {/* Review form */}
            {showReviewForm && (
              <form onSubmit={handleReview} className="mb-6 p-4 bg-slate-800/60 rounded-xl border border-slate-700 animate-slide-up">
                <h4 className="text-slate-200 font-medium mb-3">Your Review</h4>
                <div className="form-group mb-3">
                  <label className="form-label">Rating</label>
                  <StarInput value={reviewForm.rating} onChange={(r) => setReviewForm((f) => ({ ...f, rating: r }))} />
                </div>
                <div className="form-group mb-3">
                  <label className="form-label">Comment</label>
                  <textarea
                    rows={3}
                    placeholder="Share your experience..."
                    value={reviewForm.comment}
                    onChange={(e) => setReviewForm((f) => ({ ...f, comment: e.target.value }))}
                    className="w-full resize-none"
                  />
                </div>
                <div className="flex gap-2">
                  <button type="submit" disabled={reviewLoading} className="btn-primary flex items-center gap-2 !py-2 text-sm">
                    {reviewLoading ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                    Submit
                  </button>
                  <button type="button" onClick={() => setShowReviewForm(false)} className="btn-secondary !py-2 text-sm">Cancel</button>
                </div>
              </form>
            )}

            {canReviewData?.hasReviewed && (
              <div className="mb-4 p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center gap-2 text-emerald-400 text-sm">
                <CheckCircle2 size={15} /> You have already reviewed this property.
              </div>
            )}

            {reviews.length === 0 ? (
              <div className="text-center py-8 text-slate-500">
                <MessageSquare size={32} className="mx-auto mb-2 opacity-40" />
                <p>No reviews yet. Be the first!</p>
              </div>
            ) : (
              <div className="space-y-4">
                {reviews.map((review) => (
                  <div key={review._id} className="p-4 bg-slate-800/40 rounded-xl border border-slate-700/50">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-brand-500/20 border border-brand-500/30 flex items-center justify-center text-brand-400 font-bold text-sm">
                          {review.userId?.name?.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <p className="text-slate-200 font-medium text-sm">{review.userId?.name}</p>
                          <p className="text-slate-500 text-xs">
                            {new Date(review.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                          </p>
                        </div>
                      </div>
                      <StarDisplay rating={review.rating} size={13} />
                    </div>
                    <p className="text-slate-400 mt-3 text-sm leading-relaxed">{review.comment}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: Booking & Chat panels */}
        <div className="lg:col-span-1">
          <div className="sticky top-24 space-y-6 max-h-[calc(100vh-8rem)] overflow-y-auto pr-1">
            {/* Booking panel */}
            <div className="card p-6">
              <h3 className="font-display text-xl font-semibold text-slate-100 mb-4">Booking</h3>

              {!isAuthenticated ? (
                <div className="text-center py-4">
                  <p className="text-slate-400 text-sm mb-4">Sign in to send a booking request</p>
                  <Link to="/login" className="btn-primary w-full block text-center">Sign In</Link>
                </div>
              ) : isOwnerOfProperty ? (
                <div className="p-3 rounded-lg bg-slate-800 text-slate-400 text-sm text-center">
                  You own this property.{' '}
                  <Link to={`/owner/properties/${id}/edit`} className="text-brand-400 hover:underline">Edit it</Link>
                </div>
              ) : !isTenant ? (
                <div className="p-3 rounded-lg bg-slate-800 text-slate-400 text-sm text-center">
                  Only tenants can book properties.
                </div>
              ) : existingBooking ? (
                <div className="space-y-4">
                  <div className="p-4 rounded-xl bg-slate-800 border border-slate-700">
                    <p className="text-slate-400 text-sm mb-2">Your booking status:</p>
                    <BookingStatusBadge status={existingBooking.status} />
                    {existingBooking.status === 'pending' && (
                      <p className="text-slate-500 text-xs mt-2">Your request is under review by the owner.</p>
                    )}
                    {existingBooking.status === 'approved' && (
                      <p className="text-emerald-400 text-xs mt-2">Congratulations! Your booking is approved.</p>
                    )}
                    {existingBooking.status === 'rejected' && (
                      <p className="text-red-400 text-xs mt-2">Your request was not accepted this time.</p>
                    )}
                  </div>
                  <Link to="/tenant/dashboard" className="btn-secondary w-full block text-center text-sm">
                    View in Dashboard
                  </Link>
                </div>
              ) : !property.availability ? (
                <div className="p-4 rounded-xl bg-slate-800 flex items-center gap-2 text-slate-400 text-sm">
                  <XCircle size={16} className="text-red-400 flex-shrink-0" />
                  This property is currently unavailable.
                </div>
              ) : (
                <>
                  {!showBookingForm ? (
                    <button onClick={() => setShowBookingForm(true)} className="btn-primary w-full flex items-center justify-center gap-2">
                      <Send size={16} /> Send Booking Request
                    </button>
                  ) : (
                    <form onSubmit={handleBooking} className="space-y-4 animate-slide-up">
                      <div className="form-group">
                        <label className="form-label flex items-center gap-1.5">
                          <Calendar size={13} /> Move-in Date
                        </label>
                        <input
                          type="date"
                          value={bookingForm.moveInDate}
                          onChange={(e) => setBookingForm((f) => ({ ...f, moveInDate: e.target.value }))}
                          min={new Date().toISOString().split('T')[0]}
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Duration (months)</label>
                        <input
                          type="number"
                          placeholder="e.g. 12"
                          min={1}
                          value={bookingForm.duration}
                          onChange={(e) => setBookingForm((f) => ({ ...f, duration: e.target.value }))}
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label flex items-center gap-1.5">
                          <MessageSquare size={13} /> Message to Owner
                        </label>
                        <textarea
                          rows={3}
                          placeholder="Introduce yourself..."
                          value={bookingForm.message}
                          onChange={(e) => setBookingForm((f) => ({ ...f, message: e.target.value }))}
                          className="w-full resize-none"
                        />
                      </div>
                      <div className="flex gap-2">
                        <button type="submit" disabled={bookingLoading} className="btn-primary flex-1 flex items-center justify-center gap-2">
                          {bookingLoading ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
                          Submit
                        </button>
                        <button type="button" onClick={() => setShowBookingForm(false)} className="btn-secondary">Cancel</button>
                      </div>
                    </form>
                  )}
                </>
              )}
            </div>

            {/* Ask about this property */}
            <div className="card p-6">
              <h3 className="font-display text-xl font-semibold text-slate-100 mb-4">Ask about this property</h3>
              <div className="space-y-4">
                {chatMessages.map((message, index) => (
                  <div
                    key={`${message.role}-${index}`}
                    className={`rounded-2xl p-4 ${message.role === 'ai' ? 'bg-slate-900 border border-slate-700 text-slate-200' : 'bg-slate-800 border border-slate-700 text-slate-100 self-end'}`}
                  >
                    <p className="text-sm leading-6">{message.text}</p>
                  </div>
                ))}
              </div>
              <form onSubmit={handleSendQuestion} className="mt-5 space-y-3">
                <textarea
                  rows={3}
                  value={chatQuestion}
                  onChange={(e) => setChatQuestion(e.target.value)}
                  placeholder="Type your question..."
                  className="w-full resize-none bg-slate-950 border border-slate-700 text-slate-100 p-3 rounded-2xl"
                />
                <button
                  type="submit"
                  disabled={chatLoading || !chatQuestion.trim()}
                  className="btn-primary w-full flex items-center justify-center gap-2"
                >
                  {chatLoading ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
                  Send
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
