import React, { createContext, useContext, useEffect, useState } from 'react';
import { api, getToken, setToken } from '../services/api';

const AuthContext = createContext(null);

export const ROLE_DASHBOARD_ROUTES = {
  admin: '/super-admin/dashboard',
  gov_authority: '/central/dashboard',
  accessibility_officer: '/accessibility/dashboard',
  emergency_team: '/emergency/dashboard',
  logistics_manager: '/logistics/dashboard',
  warehouse_manager: '/warehouse/dashboard',
  driver: '/driver/dashboard',
  citizen: '/citizen/dashboard',
};

export const LOGIN_ROLE_OPTIONS = [
  { value: 'admin', label: 'System Administrator' },
  { value: 'gov_authority', label: 'Government Authority' },
  { value: 'logistics_manager', label: 'Logistics Manager' },
  { value: 'warehouse_manager', label: 'Warehouse Manager' },
  { value: 'emergency_team', label: 'Emergency Response Team' },
  { value: 'accessibility_officer', label: 'Accessibility Officer / Planner' },
  { value: 'driver', label: 'Transporter / Driver' },
  { value: 'citizen', label: 'Citizen / Customer' },
];

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [roleMeta, setRoleMeta] = useState(null);
  const [allRoles, setAllRoles] = useState({});
  const [demoAccounts, setDemoAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [rainfallMultiplier, setRainfallMultiplier] = useState(1.0);
  const [authDrawer, setAuthDrawer] = useState({ open: false, mode: 'login' });
  const [authPopup, setAuthPopup] = useState(null);

  const openAuthDrawer = (mode = 'login') => setAuthDrawer({ open: true, mode });
  const closeAuthDrawer = () => setAuthDrawer((prev) => ({ ...prev, open: false }));
  const clearAuthPopup = () => setAuthPopup(null);

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const demos = await api.getDemoAccounts();
        if (active) {
          setDemoAccounts(demos.accounts || []);
          setAllRoles(demos.roleMeta || {});
        }
      } catch {}

      if (getToken()) {
        try {
          const data = await api.me();
          if (active) {
            setUser(data.user);
            setRoleMeta(data.roleMeta);
          }
        } catch {
          setToken(null);
        }
      }
      if (active) setLoading(false);
    }
    init();
    return () => { active = false; };
  }, []);

  async function login(email, password, selectedRole) {
    try {
      const data = await api.login(email, password, selectedRole);
      setToken(data.token);
      setUser(data.user);
      setRoleMeta(data.roleMeta);
      setAuthPopup({ type: 'login', user: data.user });
      return data.user;
    } catch (err) {
      if (err.code === 'ROLE_MISMATCH') {
        setAuthPopup({
          type: 'role_mismatch',
          message: err.message,
          selectedRoleLabel: err.data?.selectedRoleLabel || selectedRole,
          actualRoleLabel: err.data?.actualRoleLabel || err.data?.actualRole,
        });
      }
      throw err;
    }
  }

  async function register(payload) {
    const data = await api.register(payload);
    setToken(data.token);
    setUser(data.user);
    setRoleMeta(data.roleMeta);
    setAuthPopup({ type: 'register', user: data.user });
    return data.user;
  }

  function logout() {
    setToken(null);
    setUser(null);
    setRoleMeta(null);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        roleMeta,
        allRoles,
        demoAccounts,
        loading,
        login,
        register,
        logout,
        rainfallMultiplier,
        setRainfallMultiplier,
        authDrawer,
        openAuthDrawer,
        closeAuthDrawer,
        authPopup,
        clearAuthPopup,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
