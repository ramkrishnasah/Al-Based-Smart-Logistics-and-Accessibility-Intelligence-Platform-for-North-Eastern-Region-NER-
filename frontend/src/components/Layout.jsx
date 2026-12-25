import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  CloudRain,
  Home,
  LogIn,
  LogOut,
  Map as MapIcon,
  Menu,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { ROLE_NAV_CONFIG, ROUTE_TITLES } from '../config/roleNav';
import AiChatbot from './AiChatbot';
import AuthSlideDrawer from './AuthSlideDrawer';
import SiteFooter from './SiteFooter';

export default function Layout({ children }) {
  const { user, roleMeta, logout, rainfallMultiplier, setRainfallMultiplier, openAuthDrawer } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [emergencyCount, setEmergencyCount] = useState(0);
  // Role-specific sidebar configuration (defaults to signed-in user's role or 'all' for demo browsing)
  const [navRoleOverride, setNavRoleOverride] = useState('');

  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    // When user logs in/switches account, automatically snap sidebar to that role's own navigation!
    setNavRoleOverride('');
  }, [user?.role]);

  useEffect(() => {
    api
      .getOverview(rainfallMultiplier)
      .then((d) => {
        setNotifications(d.notifications || []);
        setEmergencyCount(d.kpis?.activeEmergencies || 0);
      })
      .catch(() => {});
  }, [location.pathname, rainfallMultiplier]);

  const activeNavKey = navRoleOverride || user?.role || 'all';
  const navConfig = ROLE_NAV_CONFIG[activeNavKey] || ROLE_NAV_CONFIG.all;
  const unreadCount = notifications.filter((n) => !n.read).length;

  async function markAllRead() {
    if (user) {
      await api.readAllNotifications().catch(() => {});
    }
    setNotifications((list) => list.map((n) => ({ ...n, read: true })));
  }

  function handleLogout() {
    logout();
    navigate('/login');
  }

  const initials = (user?.name || 'U')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="app-shell" style={sidebarCollapsed ? { gridTemplateColumns: '1fr' } : undefined}>
      {!sidebarCollapsed && (
      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <Link to="/" className="brand-mark" title="Home Page">
            <MapIcon size={19} />
          </Link>
          <div style={{ minWidth: 0 }}>
            <div className="brand-title">NER SmartLogistics</div>
            <div className="brand-sub" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <span style={{ width: 7, height: 7, borderRadius: '50%', background: navConfig.color, display: 'inline-block' }} />
              {navConfig.label} Nav
            </div>
          </div>
          <button
            className="btn btn-icon btn-ghost mobile-menu-btn"
            style={{ marginLeft: 'auto', color: '#cbd5e1' }}
            onClick={() => setSidebarOpen(false)}
          >
            <X size={18} />
          </button>
        </div>

        {/* Interactive Role Navigation Switcher */}
        <div style={{ padding: '10px 12px 4px', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
          <label style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: '#64748b', display: 'block', marginBottom: 4 }}>
            Role Navigation Menu
          </label>
          <select
            value={activeNavKey}
            onChange={(e) => setNavRoleOverride(e.target.value)}
            aria-label="Preview role-specific navigation"
            style={{
              width: '100%',
              background: '#162033',
              color: '#f1f5f9',
              border: '1px solid rgba(255,255,255,0.14)',
              borderRadius: 8,
              padding: '6px 8px',
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            {Object.entries(ROLE_NAV_CONFIG).map(([key, cfg]) => (
              <option key={key} value={key}>
                {cfg.label} ({cfg.badge})
              </option>
            ))}
          </select>
        </div>

        <nav className="sidebar-nav">
          <NavLink to="/" end className="nav-link" style={{ marginBottom: 4 }}>
            <Home size={16} />
            <span>Home Page</span>
          </NavLink>

          {navConfig.groups.map((group) => (
            <div key={group.label}>
              <div className="nav-group-label">{group.label}</div>
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                  >
                    <Icon size={16} />
                    <span>{item.label}</span>
                    {(item.to === '/emergency/dashboard' || item.to === '/emergencies') && emergencyCount > 0 && (
                      <span className="nav-badge">{emergencyCount}</span>
                    )}
                  </NavLink>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="sidebar-footer">
          {user ? (
            <div className="user-chip">
              <div className="user-avatar" style={{ background: roleMeta?.color || '#0f766e' }}>
                {initials}
              </div>
              <div style={{ minWidth: 0, flex: 1 }}>
                <div className="user-name" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {user.name}
                </div>
                <div className="user-role">
                  {roleMeta?.tier ? `${roleMeta.tier} · ` : ''}{roleMeta?.short || user.role}
                </div>
              </div>
              <button className="btn btn-icon btn-ghost" style={{ color: '#94a3b8' }} onClick={() => openAuthDrawer('login')} title="Login / Switch Role">
                <Users size={15} />
              </button>
              <button className="btn btn-icon btn-ghost" style={{ color: '#94a3b8' }} onClick={handleLogout} title="Sign out">
                <LogOut size={16} />
              </button>
            </div>
          ) : (
            <div className="grid" style={{ gap: 8 }}>
              <div className="user-role" style={{ textAlign: 'center' }}>Viewing as Guest</div>
              <div className="flex gap-2">
                <button className="btn btn-primary btn-sm" style={{ flex: 1 }} onClick={() => openAuthDrawer('login')}>
                  <LogIn size={13} /> Login
                </button>
                <button className="btn btn-outline btn-sm" style={{ flex: 1, background: 'transparent', color: '#e2e8f0', borderColor: 'rgba(255,255,255,0.2)' }} onClick={() => openAuthDrawer('register')}>
                  Sign Up
                </button>
              </div>
            </div>
          )}
        </div>
      </aside>
      )}

      <div className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button className="btn btn-outline btn-icon mobile-menu-btn" onClick={() => setSidebarOpen(true)}>
              <Menu size={18} />
            </button>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => setSidebarCollapsed((c) => !c)}
              title={sidebarCollapsed ? 'Show navigation sidebar' : 'Hide sidebar for full-width view'}
              style={{ padding: '6px 10px' }}
            >
              <Menu size={15} /> {sidebarCollapsed ? 'Show Menu' : 'Hide Sidebar'}
            </button>
            <div>
              <div className="topbar-title">{ROUTE_TITLES[location.pathname] || 'NER SmartLogistics Platform'}</div>
            </div>
          </div>

          <div className="topbar-right">
            <div className="sim-pill" title="Simulate monsoon rainfall intensity to stress-test AI landslide & flood risk models">
              <CloudRain size={14} color="#0284c7" />
              <span>Monsoon Sim</span>
              <input
                type="range"
                min="0.6"
                max="1.8"
                step="0.1"
                value={rainfallMultiplier}
                onChange={(e) => setRainfallMultiplier(parseFloat(e.target.value))}
              />
              <strong>{Math.round(rainfallMultiplier * 100)}%</strong>
            </div>

            <button className="btn btn-outline btn-sm" onClick={() => openAuthDrawer('login')} title="Slide down Login panel">
              <LogIn size={14} /> Login
            </button>

            <button className="btn btn-primary btn-sm" onClick={() => openAuthDrawer('register')} title="Slide down Create Account panel">
              <UserPlus size={14} /> Create Account
            </button>

            <button
              className="btn btn-outline btn-icon"
              style={{ position: 'relative' }}
              onClick={() => setNotifOpen((o) => !o)}
              title="Notifications"
            >
              <Bell size={16} />
              {unreadCount > 0 && (
                <span
                  style={{
                    position: 'absolute',
                    top: -4,
                    right: -4,
                    width: 17,
                    height: 17,
                    borderRadius: '50%',
                    background: '#dc2626',
                    color: '#fff',
                    fontSize: 10,
                    fontWeight: 800,
                    display: 'grid',
                    placeItems: 'center',
                  }}
                >
                  {unreadCount}
                </span>
              )}
            </button>
          </div>

          {notifOpen && (
            <div className="popover">
              <div className="card-header" style={{ padding: '11px 14px' }}>
                <strong style={{ fontSize: 13 }}>Alerts & Notifications</strong>
                <button className="btn btn-ghost btn-sm" onClick={markAllRead}>Mark all read</button>
              </div>
              <div style={{ maxHeight: 320, overflowY: 'auto' }}>
                {notifications.length === 0 ? (
                  <div className="card-pad muted text-sm">No notifications.</div>
                ) : (
                  notifications.map((n) => (
                    <div
                      key={n.id}
                      style={{
                        padding: '10px 14px',
                        borderBottom: '1px solid #f1f5f9',
                        background: n.read ? '#fff' : '#f0f9ff',
                      }}
                    >
                      <div className="flex justify-between items-center gap-2">
                        <strong style={{ fontSize: 12.5 }}>{n.title}</strong>
                        <span className={`badge ${n.type === 'danger' ? 'badge-red' : n.type === 'warning' ? 'badge-amber' : 'badge-blue'}`}>
                          {n.type}
                        </span>
                      </div>
                      <div className="muted text-xs" style={{ marginTop: 3 }}>{n.message}</div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </header>

        <main className="page-content">{children}</main>
        <SiteFooter />
      </div>

      <AuthSlideDrawer />
      <AiChatbot />
    </div>
  );
}
