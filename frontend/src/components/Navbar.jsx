// frontend/src/components/Navbar.jsx
import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Home, LayoutDashboard, LogOut, LogIn, UserPlus, Menu, X, Building2 } from 'lucide-react';

export default function Navbar() {
  const { user, isAuthenticated, logout, isOwner, isTenant } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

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

          {/* Mobile menu button */}
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="md:hidden p-2 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800"
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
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
