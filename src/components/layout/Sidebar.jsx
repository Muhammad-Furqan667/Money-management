import { NavLink } from 'react-router-dom'
import {
  FiGrid, FiArrowDownCircle, FiArrowUpCircle, FiPieChart, FiClock,
  FiShoppingCart, FiUsers, FiCalendar, FiSearch, FiSettings, FiX, FiTrendingUp,
} from 'react-icons/fi'
import './Sidebar.css'

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: <FiGrid /> },
  { to: '/income', label: 'Income', icon: <FiArrowDownCircle /> },
  { to: '/expenses', label: 'Expenses', icon: <FiArrowUpCircle /> },
  { to: '/budgets', label: 'Budgets', icon: <FiPieChart /> },
  { to: '/overtime', label: 'Overtime', icon: <FiClock /> },
  { to: '/grocery', label: 'Grocery Planner', icon: <FiShoppingCart /> },
  { to: '/loans', label: 'Loans & Borrowing', icon: <FiUsers /> },
  { to: '/history', label: 'Monthly History', icon: <FiCalendar /> },
  { to: '/search', label: 'Search', icon: <FiSearch /> },
  { to: '/settings', label: 'Settings', icon: <FiSettings /> },
]

export default function Sidebar({ open, onClose }) {
  return (
    <>
      {open && <div className="sidebar-overlay" onClick={onClose} />}
      <aside className={`sidebar ${open ? 'sidebar-open' : ''}`}>
        <div className="sidebar-brand">
          <span className="sidebar-brand-icon"><FiTrendingUp /></span>
          <span className="sidebar-brand-text">Finlytics</span>
          <button className="sidebar-close" onClick={onClose} aria-label="Close menu"><FiX /></button>
        </div>

        <nav className="sidebar-nav">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) => `sidebar-link ${isActive ? 'sidebar-link-active' : ''}`}
              onClick={onClose}
            >
              <span className="sidebar-link-icon">{item.icon}</span>
              <span className="sidebar-link-text">{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <p>Finlytics v1.0</p>
        </div>
      </aside>
    </>
  )
}
