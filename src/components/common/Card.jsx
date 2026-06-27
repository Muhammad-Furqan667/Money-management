import './Card.css'

export default function Card({ children, className = '', noPadding = false, hoverable = false, ...rest }) {
  return (
    <div
      className={`card ${noPadding ? 'card-no-padding' : ''} ${hoverable ? 'card-hoverable' : ''} ${className}`}
      {...rest}
    >
      {children}
    </div>
  )
}

export function StatCard({ icon, label, value, trend, trendLabel, accent = 'brand' }) {
  return (
    <Card className={`stat-card stat-card-${accent}`} hoverable>
      <div className="stat-card-top">
        <span className="stat-card-icon">{icon}</span>
        {trend != null && (
          <span className={`stat-card-trend ${trend >= 0 ? 'trend-up' : 'trend-down'}`}>
            {trend >= 0 ? '▲' : '▼'} {Math.abs(trend)}%
          </span>
        )}
      </div>
      <div className="stat-card-value">{value}</div>
      <div className="stat-card-label">{label}</div>
      {trendLabel && <div className="stat-card-trend-label">{trendLabel}</div>}
    </Card>
  )
}
