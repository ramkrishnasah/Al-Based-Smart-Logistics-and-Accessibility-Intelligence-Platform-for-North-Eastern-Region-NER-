import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Bell,
  CloudRain,
  Home,
  LayoutDashboard,
  LogOut,
  Map as MapIcon,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  User,
  X,
} from 'lucide-react';
import { ROLE_DASHBOARD_ROUTES, useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { ROLE_NAV_CONFIG, ROUTE_TITLES } from '../config/roleNav';
import AiChatbot from './AiChatbot';
import AuthSlideDrawer from './AuthSlideDrawer';
import SiteFooter from './SiteFooter';

const SIDEBAR_STORAGE_KEY = 'ner_sidebar_collapsed';

export default function Layout({ children }) {
  const { user, roleMeta, logout, rainfallMultiplier, setRainfallMultiplier } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    try {
      return localStorage.getItem(SIDEBAR_STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [emergencyCount, setEmergencyCount] = useState(0);
  const [profileOpen, setProfileOpen] = useState(false);
  const profileWrapRef = useRef(null);
  const profileCloseTimer = useRef(null);

  const openProfileMenu = () => {
    if (profileCloseTimer.current) {
      clearTimeout(profileCloseTimer.current);
      profileCloseTimer.current = null;
    }
    setProfileOpen(true);
  };

  const scheduleCloseProfileMenu = () => {
    if (profileCloseTimer.current) clearTimeout(profileCloseTimer.current);
    profileCloseTimer.current = setTimeout(() => setProfileOpen(false), 150);
  };

  useEffect(() => () => {
    if (profileCloseTimer.current) clearTimeout(profileCloseTimer.current);
  }, []);

  useEffect(() => {
    if (!profileOpen) return undefined;
    const onOutside = (e) => {
      if (profileWrapRef.current && !profileWrapRef.current.contains(e.target)) setProfileOpen(false);
    };
    const onEsc = (e) => {
      if (e.key === 'Escape') setProfileOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onEsc);
    };
  }, [profileOpen]);

  const userDashboardRoute = user ? ROLE_DASHBOARD_ROUTES[user.role] || roleMeta?.homeRoute || '/dashboard' : '/';
  const userAccent = roleMeta?.color || '#0f766e';
  // Role-specific sidebar configuration (defaults to signed-in user's role or 'all' for demo browsing)
  const [navRoleOverride, setNavRoleOverride] = useState('');

  const toggleSidebar = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SIDEBAR_STORAGE_KEY, next ? '1' : '0');
      } catch {}
      return next;
    });
  };

  // Keyboard shortcut: Ctrl+B / Cmd+B toggles sidebar; Esc closes mobile drawer
  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
        const tag = e.target?.tagName?.toLowerCase();
        if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
        e.preventDefault();
        if (window.innerWidth <= 900) {
          setSidebarOpen((o) => !o);
        } else {
          toggleSidebar();
        }
      } else if (e.key === 'Escape' && sidebarOpen) {
        setSidebarOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [sidebarOpen]);

  // Notify charts & GIS maps to reflow cleanly when sidebar finishes sliding
  useEffect(() => {
    const t = setTimeout(() => {
      window.dispatchEvent(new Event('resize'));
    }, 260);
    return () => clearTimeout(t);
  }, [sidebarCollapsed]);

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
    setProfileOpen(false);
    logout();
    navigate('/');
  }

  const initials = (user?.name || 'U')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className={`app-shell ${sidebarCollapsed ? 'is-collapsed' : ''}`}>
      {/* Mobile drawer backdrop */}
      {sidebarOpen && (
        <div
          className="sidebar-backdrop"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        id="app-sidebar"
        className={`sidebar ${sidebarOpen ? 'open' : ''} ${sidebarCollapsed ? 'is-collapsed' : ''}`}
        aria-hidden={sidebarCollapsed && !sidebarOpen}
      >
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
              <button className="btn btn-icon btn-ghost" style={{ color: '#94a3b8' }} onClick={handleLogout} title="Sign out">
                <LogOut size={16} />
              </button>
            </div>
          ) : (
            <div className="grid" style={{ gap: 8 }}>
              <div className="user-role" style={{ textAlign: 'center' }}>Viewing as Guest</div>
              <Link
                to="/"
                className="btn btn-outline btn-sm"
                style={{ justifyContent: 'center', background: 'transparent', color: '#e2e8f0', borderColor: 'rgba(255,255,255,0.2)' }}
              >
                <Home size={13} /> Go to Home Page
              </Link>
            </div>
          )}
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="btn btn-outline btn-icon mobile-menu-btn"
              onClick={() => setSidebarOpen((o) => !o)}
              aria-label={sidebarOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={sidebarOpen}
              aria-controls="app-sidebar"
            >
              {sidebarOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
            <button
              type="button"
              className={`btn btn-outline btn-sm desktop-sidebar-btn ${sidebarCollapsed ? 'is-collapsed' : ''}`}
              onClick={toggleSidebar}
              aria-expanded={!sidebarCollapsed}
              aria-controls="app-sidebar"
              title={sidebarCollapsed ? 'Show navigation sidebar (Ctrl+B)' : 'Hide navigation sidebar (Ctrl+B)'}
            >
              {sidebarCollapsed ? <PanelLeftOpen size={15} /> : <PanelLeftClose size={15} />}
              <span>{sidebarCollapsed ? 'Show Sidebar' : 'Hide Sidebar'}</span>
              <kbd className="sidebar-kbd">Ctrl+B</kbd>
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

            <Link
              to="/"
              className="btn btn-outline btn-sm"
              title="Back to Home Page"
              style={{ whiteSpace: 'nowrap' }}
            >
              <Home size={14} /> Home
            </Link>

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

            {user && (
              <>
                <button
                  type="button"
                  className="tb-logout-btn"
                  onClick={handleLogout}
                  title="Sign out"
                >
                  <LogOut size={14} /> <span>Logout</span>
                </button>

                <div
                  ref={profileWrapRef}
                  className="tb-profile-wrap"
                  onMouseEnter={openProfileMenu}
                  onMouseLeave={scheduleCloseProfileMenu}
                >
                  <button
                    type="button"
                    className={`tb-profile-btn ${profileOpen ? 'is-open' : ''}`}
                    style={{ '--tb-prof-col': userAccent }}
                    aria-haspopup="menu"
                    aria-expanded={profileOpen}
                    aria-label="Open profile menu"
                    onClick={() => setProfileOpen((o) => !o)}
                  >
                    <span className="tb-profile-avatar">
                      <User size={15} />
                    </span>
                    <span className="tb-profile-online" aria-hidden="true" />
                  </button>

                  {profileOpen && (
                    <div
                      className="tb-profile-card"
                      role="menu"
                      onMouseEnter={openProfileMenu}
                      onMouseLeave={scheduleCloseProfileMenu}
                    >
                      <div className="tb-profile-head">
                        <span className="tb-profile-initials" style={{ background: userAccent }}>
                          {initials}
                        </span>
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div className="tb-profile-name">{user.name}</div>
                          <div className="tb-profile-email">{user.email}</div>
                          <span
                            className="tb-profile-role"
                            style={{ color: userAccent, borderColor: `${userAccent}40`, background: `${userAccent}14` }}
                          >
                            {user.customRole || roleMeta?.label || roleMeta?.short || user.role}
                          </span>
                        </div>
                      </div>

                      <div className="tb-profile-list">
                        <button
                          type="button"
                          role="menuitem"
                          className="tb-profile-item"
                          onClick={() => {
                            setProfileOpen(false);
                            navigate(userDashboardRoute);
                          }}
                        >
                          <span className="tb-profile-ico" style={{ color: userAccent, background: `${userAccent}14` }}>
                            <LayoutDashboard size={15} />
                          </span>
                          <span className="tb-profile-text">
                            <strong>Dashboard</strong>
                            <small>{roleMeta?.short || user.role} portal</small>
                          </span>
                          <ArrowRight size={13} color="#94a3b8" />
                        </button>

                        <Link
                          to="/settings"
                          role="menuitem"
                          className="tb-profile-item"
                          onClick={() => setProfileOpen(false)}
                        >
                          <span className="tb-profile-ico" style={{ color: '#475569', background: '#f1f5f9' }}>
                            <Settings size={15} />
                          </span>
                          <span className="tb-profile-text">
                            <strong>Profile Settings</strong>
                            <small>Account &amp; preferences</small>
                          </span>
                          <ArrowRight size={13} color="#94a3b8" />
                        </Link>
                      </div>

                      <div className="tb-profile-foot">
                        <button type="button" role="menuitem" className="tb-profile-logout" onClick={handleLogout}>
                          <LogOut size={14} /> Logout
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}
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
