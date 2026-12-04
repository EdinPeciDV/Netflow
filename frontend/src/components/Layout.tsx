import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import Breadcrumbs from './Breadcrumbs';
import './Layout.css';

export default function Layout() {
  const { logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  function handleLogout() {
    logout();
    navigate('/login');
  }

  function closeSidebar() {
    setSidebarOpen(false);
  }

  return (
    <div className="app-layout">
      <button
        className="sidebar-toggle"
        onClick={() => setSidebarOpen(!sidebarOpen)}
        aria-label="Toggle navigation"
      >
        <span className="hamburger" />
      </button>
      {sidebarOpen && <div className="sidebar-overlay" onClick={closeSidebar} />}
      <aside className={`sidebar ${sidebarOpen ? 'sidebar--open' : ''}`}>
        <h1 className="sidebar-title">NetFlow</h1>
        <nav>
          <NavLink to="/" end onClick={closeSidebar}>Dashboard</NavLink>
          <NavLink to="/devices" onClick={closeSidebar}>Devices</NavLink>
          <NavLink to="/flows" onClick={closeSidebar}>Flows</NavLink>
          <NavLink to="/alerts" onClick={closeSidebar}>Alerts</NavLink>
          <NavLink to="/alert-rules" onClick={closeSidebar}>Alert Rules</NavLink>
          <NavLink to="/profile" onClick={closeSidebar}>Profile</NavLink>
        </nav>
        <button className="theme-toggle" onClick={toggleTheme}>
          {theme === 'dark' ? 'Light mode' : 'Dark mode'}
        </button>
        <button className="logout-btn" onClick={handleLogout}>
          Sign out
        </button>
      </aside>
      <main className="main-content">
        <Breadcrumbs />
        <Outlet />
      </main>
    </div>
  );
}
