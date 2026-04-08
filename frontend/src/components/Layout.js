import React from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: '📊' },
  { to: '/persons', label: 'Persons', icon: '👤' },
  { to: '/assets', label: 'Assets', icon: '🏦' },
  { to: '/transactions', label: 'Transactions', icon: '📋' },
  { to: '/portfolio', label: 'Portfolio', icon: '📈' },
  { to: '/reports', label: 'Reports', icon: '📄' },
];

export default function Layout() {
  const { signOut } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    signOut();
    navigate('/login');
  };

  return (
    <div style={styles.container}>
      <aside style={styles.sidebar}>
        <div style={styles.brand}>Dhan</div>
        <nav style={styles.nav}>
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              style={({ isActive }) => ({
                ...styles.navLink,
                ...(isActive ? styles.navLinkActive : {}),
              })}
            >
              <span style={styles.icon}>{item.icon}</span>
              {item.label}
            </NavLink>
          ))}
        </nav>
        <button style={styles.logoutBtn} onClick={handleLogout}>
          Sign Out
        </button>
      </aside>
      <main style={styles.main}>
        <Outlet />
      </main>
    </div>
  );
}

const styles = {
  container: { display: 'flex', minHeight: '100vh', background: '#f5f6fa' },
  sidebar: {
    width: 220, background: '#1a1a2e', color: '#fff', display: 'flex',
    flexDirection: 'column', padding: '0 0 16px 0', position: 'fixed',
    top: 0, bottom: 0, left: 0,
  },
  brand: {
    padding: '24px 20px', fontSize: 22, fontWeight: 700, color: '#90cdf4',
    borderBottom: '1px solid rgba(255,255,255,0.1)',
  },
  nav: { flex: 1, padding: '16px 0' },
  navLink: {
    display: 'flex', alignItems: 'center', padding: '10px 20px',
    color: 'rgba(255,255,255,0.7)', textDecoration: 'none', fontSize: 14,
    fontWeight: 500, transition: 'all 0.15s',
  },
  navLinkActive: {
    background: 'rgba(37,99,235,0.4)', color: '#fff',
    borderRight: '3px solid #3b82f6',
  },
  icon: { marginRight: 10, fontSize: 16 },
  logoutBtn: {
    margin: '0 16px', padding: '8px 12px', background: 'transparent',
    color: 'rgba(255,255,255,0.5)', border: '1px solid rgba(255,255,255,0.2)',
    borderRadius: 6, cursor: 'pointer', fontSize: 13,
  },
  main: { flex: 1, marginLeft: 220, padding: 24, overflowY: 'auto' },
};
