import { FiTrendingUp } from 'react-icons/fi'
import './AuthLayout.css'

export default function AuthLayout({ children, title, subtitle }) {
  return (
    <div className="auth-layout">
      <div className="auth-panel-visual">
        <div className="auth-visual-content">
          <span className="auth-visual-icon"><FiTrendingUp /></span>
          <h2>Finlytics</h2>
          <p>Track income, expenses, budgets, overtime, groceries, and loans — all in one calm, organized place.</p>
        </div>
      </div>
      <div className="auth-panel-form">
        <div className="auth-form-card fade-in">
          <h1>{title}</h1>
          {subtitle && <p className="auth-subtitle">{subtitle}</p>}
          {children}
        </div>
      </div>
    </div>
  )
}
