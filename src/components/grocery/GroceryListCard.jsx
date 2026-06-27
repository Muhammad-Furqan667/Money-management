import { FiShoppingCart, FiCopy, FiTrash2, FiCheckCircle } from 'react-icons/fi'
import Card from '../common/Card'
import { formatCurrency } from '../../utils/format'
import './GroceryListCard.css'

export default function GroceryListCard({ list, currency, onOpen, onDuplicate, onDelete }) {
  const progress = list.item_count > 0 ? Math.round((Number(list.purchased_count) / Number(list.item_count)) * 100) : 0

  return (
    <Card hoverable className="grocery-list-card" onClick={() => onOpen(list)}>
      <div className="grocery-list-card-top">
        <span className="grocery-list-card-icon"><FiShoppingCart /></span>
        <div className="grocery-list-card-actions">
          <button onClick={(e) => { e.stopPropagation(); onDuplicate(list) }} aria-label="Duplicate list"><FiCopy /></button>
          <button onClick={(e) => { e.stopPropagation(); onDelete(list) }} aria-label="Delete list"><FiTrash2 /></button>
        </div>
      </div>
      <h4>{list.title}</h4>
      <div className="grocery-list-card-meta">
        {list.is_template && <span className="pill pill-info">Template</span>}
        {list.status === 'completed' ? (
          <span className="pill pill-success"><FiCheckCircle style={{ marginRight: 4 }} />Completed</span>
        ) : (
          <span className="pill pill-neutral">{list.item_count} item{list.item_count === 1 ? '' : 's'}</span>
        )}
      </div>
      {!list.is_template && (
        <>
          <div className="grocery-list-card-progress-track">
            <div className="grocery-list-card-progress-fill" style={{ width: `${progress}%` }} />
          </div>
          <div className="grocery-list-card-figures">
            <span>Est. {formatCurrency(list.estimated_total, currency)}</span>
            {Number(list.actual_total) > 0 && <span className="text-tertiary">Actual {formatCurrency(list.actual_total, currency)}</span>}
          </div>
        </>
      )}
    </Card>
  )
}
