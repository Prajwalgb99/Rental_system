// frontend/src/components/Navbar.jsx
import { useState, useEffect } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Home, LayoutDashboard, LogOut, LogIn, UserPlus, Menu, X, Building2, Bell } from 'lucide-react';
import api from '../utils/api';

export default function Navbar() {
  const { user, isAuthenticated, logout, isOwner, isTenant } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) return;

    const fetchNotifications = async () => {
      try {
        const { data } = await api.get('/api/notifications');
        setNotifications(data.data);
      } catch (err) {
        console.error('Failed to fetch notifications', err);
      }
    };

    fetchNotifications();
    const interval = setInterval(fetchNotifications, 20000); // poll every 20 seconds

    return () => clearInterval(interval);
  }, [isAuthenticated]);

  const handleMarkAsRead = async (id) => {
    try {
      await api.patch(`/api/notifications/${id}/read`);
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
      );
    } catch (err) {
      console.error('Failed to mark notification read', err);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await api.patch('/api/notifications/read-all');
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    } catch (err) {
      console.error('Failed to mark all notifications read', err);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
    setMenuOpen(false);
  };

  return (
    <nav className="sticky top-0 z-50 bg-slate-950/90 backdrop-blur-xl border-b border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="w-8 h-8 rounded-lg bg-brand-500 flex items-center justify-center shadow-lg shadow-brand-500/30 group-hover:scale-110 transition-transform">
              <Building2 size={18} className="text-white" />
            </div>
            <span className="font-display text-xl font-bold text-slate-50">
              Nest<span className="text-brand-400">Quest</span>
            </span>
          </Link>

          {/* Desktop Nav */}
          <div className="hidden md:flex items-center gap-6">
            <NavLink
              to="/"
              className={({ isActive }) => isActive ? 'nav-link-active' : 'nav-link'}
            >
              Browse Properties
            </NavLink>

            {isOwner && (
              <NavLink
                to="/owner/dashboard"
                className={({ isActive }) => isActive ? 'nav-link-active' : 'nav-link'}
              >
                Owner Dashboard
              </NavLink>
            )}
            {isTenant && (
              <NavLink
                to="/tenant/dashboard"
                className={({ isActive }) => isActive ? 'nav-link-active' : 'nav-link'}
              >
                My Bookings
              </NavLink>
            )}

            {isAuthenticated ? (
              <div className="flex items-center gap-3">
                {/* Notification Bell Dropdown */}
                <div className="relative">
                  <button
                    onClick={() => setShowDropdown(!showDropdown)}
                    className="p-2 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-all relative"
                    aria-label="Notifications"
                  >
                    <Bell size={18} />
                    {notifications.filter((n) => !n.isRead).length > 0 && (
                      <span className="absolute top-1.5 right-1.5 w-3.5 h-3.5 rounded-full bg-brand-500 text-white font-bold text-[8px] flex items-center justify-center border border-slate-950">
                        {notifications.filter((n) => !n.isRead).length}
                      </span>
                    )}
                  </button>

                  {/* Dropdown Menu */}
                  {showDropdown && (
                    <div className="absolute right-0 mt-2 w-80 rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl p-4 z-50 animate-slide-up">
                      <div className="flex items-center justify-between border-b border-slate-800 pb-2 mb-3">
                        <span className="font-semibold text-slate-100 text-sm">Notifications</span>
                        {notifications.filter((n) => !n.isRead).length > 0 && (
                          <button
                            onClick={handleMarkAllAsRead}
                            className="text-xs text-brand-400 hover:text-brand-300 font-semibold"
                          >
                            Mark all as read
                          </button>
                        )}
                      </div>
                      <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                        {notifications.length === 0 ? (
                          <div className="py-6 text-center text-slate-500 text-xs">
                            No notifications yet.
                          </div>
                        ) : (
                          notifications.map((n) => (
                            <div
                              key={n._id}
                              onClick={() => handleMarkAsRead(n._id)}
                              className={`p-3 rounded-xl border transition-all text-left cursor-pointer ${
                                n.isRead
                                  ? 'bg-slate-950/20 border-slate-850/40 text-slate-400'
                                  : 'bg-slate-800/40 border-slate-700 text-slate-200 hover:bg-slate-800/60'
                              }`}
                            >
                              <div className="flex justify-between items-start gap-1">
                                <p className={`text-xs font-semibold ${!n.isRead && 'text-slate-100'}`}>
                                  {n.title}
                                </p>
                                {!n.isRead && (
                                  <span className="w-1.5 h-1.5 rounded-full bg-brand-500 flex-shrink-0 mt-1" />
                                )}
                              </div>
                              <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                                {n.message}
                              </p>
                              <span className="text-[9px] text-slate-500 mt-1.5 block">
                                {new Date(n.createdAt).toLocaleDateString('en-IN', {
                                  day: 'numeric',
                                  month: 'short',
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </span>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-800 border border-slate-700">
                  <div className="w-6 h-6 rounded-full bg-brand-500/20 border border-brand-500/40 flex items-center justify-center">
                    <span className="text-xs font-bold text-brand-400">
                      {user?.name?.charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <div className="text-sm">
                    <span className="text-slate-300">{user?.name?.split(' ')[0]}</span>
                    <span className="ml-1.5 text-xs text-slate-500 capitalize">({user?.role})</span>
                  </div>
                </div>
                <button onClick={handleLogout} className="btn-secondary !px-3 !py-2 flex items-center gap-1.5 text-sm">
                  <LogOut size={15} />
                  Logout
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link to="/login" className="btn-secondary !px-4 !py-2 text-sm flex items-center gap-1.5">
                  <LogIn size={15} />
                  Login
                </Link>
                <Link to="/signup" className="btn-primary !px-4 !py-2 text-sm flex items-center gap-1.5">
                  <UserPlus size={15} />
                  Sign Up
                </Link>
              </div>
            )}
          </div>

          {/* Mobile menu button & notification bell */}
          <div className="flex items-center gap-2 md:hidden">
            {isAuthenticated && (
              <div className="relative">
                <button
                  onClick={() => setShowDropdown(!showDropdown)}
                  className="p-2 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-all relative"
                  aria-label="Notifications"
                >
                  <Bell size={18} />
                  {notifications.filter((n) => !n.isRead).length > 0 && (
                    <span className="absolute top-1.5 right-1.5 w-3.5 h-3.5 rounded-full bg-brand-500 text-white font-bold text-[8px] flex items-center justify-center border border-slate-950">
                      {notifications.filter((n) => !n.isRead).length}
                    </span>
                  )}
                </button>

                {/* Dropdown Menu (Mobile) */}
                {showDropdown && (
                  <div className="absolute right-[-48px] mt-2 w-80 rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl p-4 z-50 animate-slide-up">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-2 mb-3">
                      <span className="font-semibold text-slate-100 text-sm">Notifications</span>
                      {notifications.filter((n) => !n.isRead).length > 0 && (
                        <button
                          onClick={handleMarkAllAsRead}
                          className="text-xs text-brand-400 hover:text-brand-300 font-semibold"
                        >
                          Mark all as read
                        </button>
                      )}
                    </div>
                    <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                      {notifications.length === 0 ? (
                        <div className="py-6 text-center text-slate-500 text-xs">
                          No notifications yet.
                        </div>
                      ) : (
                        notifications.map((n) => (
                          <div
                            key={n._id}
                            onClick={() => { handleMarkAsRead(n._id); setShowDropdown(false); }}
                            className={`p-3 rounded-xl border transition-all text-left cursor-pointer ${
                              n.isRead
                                ? 'bg-slate-950/20 border-slate-850/40 text-slate-400'
                                : 'bg-slate-800/40 border-slate-700 text-slate-200 hover:bg-slate-800/60'
                            }`}
                          >
                            <div className="flex justify-between items-start gap-1">
                              <p className={`text-xs font-semibold ${!n.isRead && 'text-slate-100'}`}>
                                {n.title}
                              </p>
                              {!n.isRead && (
                                <span className="w-1.5 h-1.5 rounded-full bg-brand-500 flex-shrink-0 mt-1" />
                              )}
                            </div>
                            <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                              {n.message}
                            </p>
                            <span className="text-[9px] text-slate-500 mt-1.5 block">
                              {new Date(n.createdAt).toLocaleDateString('en-IN', {
                                day: 'numeric',
                                month: 'short',
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            <button
              onClick={() => setMenuOpen(!menuOpen)}
              className="p-2 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800"
            >
              {menuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile menu */}
      {menuOpen && (
        <div className="md:hidden border-t border-slate-800 bg-slate-950 px-4 py-4 flex flex-col gap-3 animate-slide-up">
          <Link to="/" onClick={() => setMenuOpen(false)} className="nav-link py-2">Browse Properties</Link>
          {isOwner && <Link to="/owner/dashboard" onClick={() => setMenuOpen(false)} className="nav-link py-2">Owner Dashboard</Link>}
          {isTenant && <Link to="/tenant/dashboard" onClick={() => setMenuOpen(false)} className="nav-link py-2">My Bookings</Link>}
          {isAuthenticated ? (
            <button onClick={handleLogout} className="btn-secondary text-left flex items-center gap-2 text-sm">
              <LogOut size={15} /> Logout
            </button>
          ) : (
            <div className="flex flex-col gap-2">
              <Link to="/login" onClick={() => setMenuOpen(false)} className="btn-secondary text-center">Login</Link>
              <Link to="/signup" onClick={() => setMenuOpen(false)} className="btn-primary text-center">Sign Up</Link>
            </div>
          )}
        </div>
      )}
    </nav>
  );
}
