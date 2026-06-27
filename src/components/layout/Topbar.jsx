import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { FiMenu, FiSun, FiMoon, FiLogOut, FiUser, FiSearch } from 'react-icons/fi'
import { useTheme } from '../../context/ThemeContext'
import { useAuth } from '../../context/AuthContext'
import './Topbar.css'

export default function Topbar({ onMenuClick }) {
  const { theme, toggleTheme } = useTheme()
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)

  const initials = (user?.name || '?').slice(0, 1).toUpperCase()

  return (
    <header className="topbar">
      <button className="topbar-menu-btn" onClick={onMenuClick} aria-label="Open menu">
        <FiMenu />
      </button>

      <button className="topbar-search" onClick={() => navigate('/search')}>
        <FiSearch />
        <span>Search transactions, loans, lists…</span>
      </button>

      <div className="topbar-actions">
        <button className="topbar-icon-btn" onClick={toggleTheme} aria-label="Toggle theme">
          {theme === 'light' ? <FiMoon /> : <FiSun />}
        </button>

        <div className="topbar-user">
          <button className="topbar-user-btn" onClick={() => setMenuOpen((v) => !v)}>
            <span className="topbar-avatar">{initials}</span>
          </button>
          {menuOpen && (
            <>
              <div className="topbar-menu-backdrop" onClick={() => setMenuOpen(false)} />
              <div className="topbar-dropdown fade-in">
                <div className="topbar-dropdown-name">{user?.name || 'User'}</div>
                <button onClick={() => { setMenuOpen(false); navigate('/settings') }}>
                  <FiUser /> Profile & Settings
                </button>
                <button onClick={() => { setMenuOpen(false); logout() }} className="topbar-dropdown-logout">
                  <FiLogOut /> Log out
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  )
}
