import { FiChevronLeft, FiChevronRight } from 'react-icons/fi'
import { monthLabel, shiftMonth } from '../../utils/format'
import './MonthSwitcher.css'

export default function MonthSwitcher({ month, onChange }) {
  return (
    <div className="month-switcher">
      <button onClick={() => onChange(shiftMonth(month, -1))} aria-label="Previous month">
        <FiChevronLeft />
      </button>
      <span>{monthLabel(month)}</span>
      <button onClick={() => onChange(shiftMonth(month, 1))} aria-label="Next month">
        <FiChevronRight />
      </button>
    </div>
  )
}
