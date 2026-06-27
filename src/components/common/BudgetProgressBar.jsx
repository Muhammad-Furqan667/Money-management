import './BudgetProgressBar.css'

export default function BudgetProgressBar({ percent, status }) {
  const clamped = Math.min(100, percent)
  return (
    <div className="budget-progress-track">
      <div className={`budget-progress-fill budget-progress-${status}`} style={{ width: `${clamped}%` }} />
    </div>
  )
}
