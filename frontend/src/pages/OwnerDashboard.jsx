// frontend/src/pages/OwnerDashboard.jsx
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus, Edit2, Trash2, CheckCircle2, XCircle, Clock,
  Building2, BookOpen, BarChart3, Loader2, Eye, AlertTriangle
} from 'lucide-react';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import BookingStatusBadge from '../components/BookingStatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import toast from 'react-hot-toast';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend
} from 'recharts';

const TABS = [
  { key: 'properties', label: 'My Properties', icon: Building2 },
  { key: 'requests', label: 'Booking Requests', icon: BookOpen },
];

export default function OwnerDashboard() {
  const { user } = useAuth();
  const [tab, setTab] = useState('properties');
  const [properties, setProperties] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [actionLoading, setActionLoading] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [propRes, bookRes, analyticsRes] = await Promise.all([
          api.get('/api/properties/my-properties'),
          api.get('/api/bookings/owner-requests'),
          api.get('/api/owner/analytics'),
        ]);
        setProperties(propRes.data.data);
        setBookings(bookRes.data.data);
        setAnalytics(analyticsRes.data.data);
      } catch {
        toast.error('Failed to load dashboard data');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const handleDelete = async (id) => {
    setActionLoading(id);
    try {
      await api.delete(`/api/properties/${id}`);
      setProperties((p) => p.filter((pr) => pr._id !== id));
      setDeleteConfirm(null);
      toast.success('Property deleted');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Delete failed');
    } finally {
      setActionLoading(null);
    }
  };

  const handleBookingAction = async (bookingId, status) => {
    setActionLoading(bookingId);
    try {
      const { data } = await api.patch(`/api/bookings/${bookingId}/status`, { status });
      setBookings((b) => b.map((bk) => bk._id === bookingId ? { ...bk, status: data.data.status } : bk));
      toast.success(`Booking ${status}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Action failed');
    } finally {
      setActionLoading(null);
    }
  };

  const stats = {
    total: analytics?.totalProperties ?? properties.length,
    active: analytics?.bookingsByStatus?.approved ?? bookings.filter((b) => b.status === 'approved').length,
    pending: analytics?.bookingsByStatus?.pending ?? bookings.filter((b) => b.status === 'pending').length,
    totalRevenue: analytics?.totalRevenue ?? 0,
  };

  const chartData = analytics?.bookingsPerProperty || [];

  const statsData = analytics?.bookingsByStatus || {};
  const pieData = Object.keys(statsData).map((status) => ({
    name: status,
    value: statsData[status]
  })).filter(item => item.value > 0);

  const COLORS = {
    approved: '#10b981',
    pending: '#f59e0b',
    rejected: '#ef4444',
    cancelled: '#64748b',
    completed: '#3b82f6'
  };

  return (
    <div className="page-container animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="section-title">Owner Dashboard</h1>
          <p className="text-slate-400 mt-1">Welcome back, {user?.name}</p>
        </div>
        <Link to="/owner/properties/new" className="btn-primary flex items-center gap-2 self-start">
          <Plus size={18} /> Add Property
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        {[
          { label: 'Total Properties', value: stats.total, icon: Building2, color: 'text-brand-400' },
          { label: 'Active Bookings', value: stats.active, icon: CheckCircle2, color: 'text-emerald-400' },
          { label: 'Pending Requests', value: stats.pending, icon: Clock, color: 'text-amber-400' },
          { label: 'Monthly Revenue', value: `₹${stats.totalRevenue.toLocaleString('en-IN')}`, icon: BarChart3, color: 'text-blue-400' },
        ].map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="card p-5">
            <Icon size={20} className={`${color} mb-3`} />
            <div className="text-2xl font-bold text-slate-100">{value}</div>
            <div className="text-slate-500 text-sm mt-0.5">{label}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8 animate-slide-up">
        {/* Demand Chart */}
        <div className="card p-6 lg:col-span-2 flex flex-col justify-between">
          <div>
            <h2 className="text-xl font-semibold text-slate-100 mb-1">Bookings per Property</h2>
            <p className="text-slate-500 text-sm mb-6">Visualizing booking demand across your active listings.</p>
          </div>
          {chartData.length === 0 ? (
            <div className="h-[250px] flex items-center justify-center rounded-2xl bg-slate-950 border border-slate-800 text-slate-500">
              No booking activity yet.
            </div>
          ) : (
            <div className="h-[250px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <XAxis 
                    dataKey="title" 
                    stroke="#64748b" 
                    fontSize={11} 
                    tickLine={false} 
                    axisLine={false} 
                    tickFormatter={(val) => val.length > 15 ? `${val.substring(0, 15)}...` : val} 
                  />
                  <YAxis stroke="#64748b" fontSize={11} tickLine={false} axisLine={false} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '12px' }}
                    labelStyle={{ color: '#f8fafc', fontWeight: 'bold' }}
                    itemStyle={{ color: '#38bdf8' }}
                    cursor={{ fill: 'rgba(56, 189, 248, 0.05)' }}
                  />
                  <Bar dataKey="count" fill="#f97316" radius={[4, 4, 0, 0]} maxBarSize={45} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Status Ratio Chart */}
        <div className="card p-6 flex flex-col justify-between">
          <div>
            <h2 className="text-xl font-semibold text-slate-100 mb-1">Booking Request Breakdown</h2>
            <p className="text-slate-500 text-sm mb-6">Distribution of booking request statuses.</p>
          </div>
          {pieData.length === 0 ? (
            <div className="h-[250px] flex items-center justify-center rounded-2xl bg-slate-950 border border-slate-800 text-slate-500">
              No requests received yet.
            </div>
          ) : (
            <div className="h-[250px] w-full relative">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[entry.name] || '#64748b'} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '12px' }}
                    itemStyle={{ color: '#f8fafc' }}
                  />
                  <Legend 
                    verticalAlign="bottom" 
                    height={36} 
                    iconType="circle"
                    formatter={(value) => <span className="text-xs text-slate-400 capitalize">{value}</span>}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 bg-slate-900 rounded-xl border border-slate-800 mb-6 w-fit">
        {TABS.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all
              ${tab === key
                ? 'bg-brand-500 text-white shadow-lg shadow-brand-500/20'
                : 'text-slate-400 hover:text-slate-200'
              }`}
          >
            <Icon size={15} />
            {label}
            {key === 'requests' && stats.pending > 0 && (
              <span className="w-5 h-5 bg-amber-500 rounded-full text-white text-xs flex items-center justify-center">
                {stats.pending}
              </span>
            )}
          </button>
        ))}
      </div>

      {loading ? <LoadingSpinner /> : (
        <>
          {/* Properties Tab */}
          {tab === 'properties' && (
            <div>
              {properties.length === 0 ? (
                <div className="card p-12 text-center">
                  <Building2 size={40} className="mx-auto text-slate-600 mb-3" />
                  <h3 className="text-slate-300 font-semibold mb-2">No properties yet</h3>
                  <p className="text-slate-500 text-sm mb-4">Start by adding your first property.</p>
                  <Link to="/owner/properties/new" className="btn-primary inline-flex items-center gap-2">
                    <Plus size={16} /> Add Property
                  </Link>
                </div>
              ) : (
                <div className="space-y-4">
                  {properties.map((property) => (
                    <div key={property._id} className="card p-5 flex gap-4">
                      {/* Image */}
                      <div className="w-24 h-20 rounded-lg overflow-hidden bg-slate-800 flex-shrink-0">
                        <img
                          src={property.images?.[0] || 'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=200&q=70'}
                          alt={property.title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      {/* Info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2 flex-wrap">
                          <div>
                            <h3 className="font-semibold text-slate-100 truncate">{property.title}</h3>
                            <p className="text-slate-400 text-sm mt-0.5">{property.location}</p>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                              property.availability ? 'bg-emerald-500/15 text-emerald-400' : 'bg-slate-700 text-slate-400'
                            }`}>
                              {property.availability ? 'Available' : 'Unavailable'}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center justify-between mt-3 flex-wrap gap-2">
                          <span className="text-brand-400 font-bold">
                            ₹{property.rent?.toLocaleString('en-IN')}/mo
                          </span>
                          <div className="flex items-center gap-2">
                            <Link
                              to={`/properties/${property._id}`}
                              className="p-2 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors"
                              title="View"
                            >
                              <Eye size={16} />
                            </Link>
                            <Link
                              to={`/owner/properties/${property._id}/edit`}
                              className="p-2 rounded-lg text-slate-400 hover:text-brand-400 hover:bg-brand-500/10 transition-colors"
                              title="Edit"
                            >
                              <Edit2 size={16} />
                            </Link>
                            {deleteConfirm === property._id ? (
                              <div className="flex items-center gap-1.5 bg-red-600/10 border border-red-600/30 rounded-lg p-1.5">
                                <span className="text-red-400 text-xs">Delete?</span>
                                <button
                                  onClick={() => handleDelete(property._id)}
                                  disabled={actionLoading === property._id}
                                  className="text-red-400 hover:text-white hover:bg-red-600 rounded p-1 transition-colors"
                                >
                                  {actionLoading === property._id
                                    ? <Loader2 size={14} className="animate-spin" />
                                    : <CheckCircle2 size={14} />
                                  }
                                </button>
                                <button
                                  onClick={() => setDeleteConfirm(null)}
                                  className="text-slate-400 hover:text-slate-200 rounded p-1"
                                >
                                  <XCircle size={14} />
                                </button>
                              </div>
                            ) : (
                              <button
                                onClick={() => setDeleteConfirm(property._id)}
                                className="p-2 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                                title="Delete"
                              >
                                <Trash2 size={16} />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Booking Requests Tab */}
          {tab === 'requests' && (
            <div>
              {bookings.length === 0 ? (
                <div className="card p-12 text-center">
                  <BookOpen size={40} className="mx-auto text-slate-600 mb-3" />
                  <h3 className="text-slate-300 font-semibold mb-1">No booking requests yet</h3>
                  <p className="text-slate-500 text-sm">Requests from tenants will appear here.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {bookings.map((booking) => (
                    <div key={booking._id} className="card p-5">
                      <div className="flex items-start justify-between gap-4 flex-wrap">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1 flex-wrap">
                            <h3 className="font-semibold text-slate-100 truncate">
                              {booking.propertyId?.title || 'Property'}
                            </h3>
                            <BookingStatusBadge status={booking.status} />
                          </div>
                          <div className="text-slate-400 text-sm space-y-1">
                            <p className="flex items-center gap-2 flex-wrap">
                              <span>Tenant: <span className="text-slate-300 font-medium">{booking.tenantId?.name}</span> ({booking.tenantId?.email})</span>
                              {booking.tenantId?.email && (
                                <a
                                  href={`mailto:${booking.tenantId.email}?subject=Regarding booking request for ${encodeURIComponent(booking.propertyId?.title || '')}`}
                                  className="text-brand-400 hover:text-brand-300 hover:underline text-xs font-semibold ml-1.5 transition-colors"
                                >
                                  Email Tenant
                                </a>
                              )}
                            </p>
                            <p>Location: <span className="text-slate-300">{booking.propertyId?.location}</span></p>
                            {booking.moveInDate && (
                              <p>Move-in: <span className="text-slate-300">
                                {new Date(booking.moveInDate).toLocaleDateString('en-IN')}
                              </span></p>
                            )}
                            {booking.duration && (
                              <p>Duration: <span className="text-slate-300">{booking.duration} months</span></p>
                            )}
                            {booking.message && (
                              <p className="italic">"{booking.message}"</p>
                            )}
                            <p className="text-slate-500 text-xs">
                              Received {new Date(booking.createdAt).toLocaleDateString('en-IN', {
                                day: 'numeric', month: 'short', year: 'numeric'
                              })}
                            </p>
                          </div>
                        </div>

                        {booking.status === 'pending' && (
                          <div className="flex gap-2 flex-shrink-0">
                            <button
                              onClick={() => handleBookingAction(booking._id, 'approved')}
                              disabled={actionLoading === booking._id}
                              className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-500/15 text-emerald-400 
                                         hover:bg-emerald-500 hover:text-white border border-emerald-500/30 text-sm font-medium transition-all"
                            >
                              {actionLoading === booking._id
                                ? <Loader2 size={14} className="animate-spin" />
                                : <CheckCircle2 size={14} />
                              }
                              Approve
                            </button>
                            <button
                              onClick={() => handleBookingAction(booking._id, 'rejected')}
                              disabled={actionLoading === booking._id}
                              className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-red-500/15 text-red-400 
                                         hover:bg-red-600 hover:text-white border border-red-500/30 text-sm font-medium transition-all"
                            >
                              {actionLoading === booking._id
                                ? <Loader2 size={14} className="animate-spin" />
                                : <XCircle size={14} />
                              }
                              Reject
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
