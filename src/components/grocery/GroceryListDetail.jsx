import { useState, useEffect, useCallback } from 'react'
import toast from 'react-hot-toast'
import { FiPlus, FiEdit2, FiTrash2, FiCheckCircle } from 'react-icons/fi'
import Modal from '../common/Modal'
import Button from '../common/Button'
import EmptyState from '../common/EmptyState'
import Spinner from '../common/Spinner'
import ConfirmDialog from '../common/ConfirmDialog'
import GroceryItemForm from '../forms/GroceryItemForm'
import {
  getGroceryListItems, addGroceryItem, updateGroceryItem, deleteGroceryItem, completeGroceryList,
} from '../../services/supabase/groceryService'
import { formatCurrency } from '../../utils/format'
import './GroceryListDetail.css'

export default function GroceryListDetail({ open, list, token, currency, onClose, onChanged }) {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [itemFormOpen, setItemFormOpen] = useState(false)
  const [editingItem, setEditingItem] = useState(null)
  const [saving, setSaving] = useState(false)
  const [confirmDeleteItem, setConfirmDeleteItem] = useState(null)
  const [confirmComplete, setConfirmComplete] = useState(false)
  const [completing, setCompleting] = useState(false)

  const load = useCallback(async () => {
    if (!list || !token) return
    setLoading(true)
    try {
      const data = await getGroceryListItems(token, list.id)
      setItems(data)
    } catch (err) {
      toast.error(err.message || 'Failed to load items.')
    } finally {
      setLoading(false)
    }
  }, [list, token])

  useEffect(() => { if (open) load() }, [open, load])

  const isCompleted = list?.status === 'completed'
  const estimatedTotal = items.reduce((sum, i) => sum + Number(i.estimated_price || 0) * Number(i.quantity || 0), 0)
  const actualTotal = items.reduce((sum, i) => sum + Number(i.actual_price || 0) * Number(i.quantity || 0), 0)
  const purchasedCount = items.filter((i) => i.purchased).length

  async function handleTogglePurchased(item) {
    try {
      await updateGroceryItem(token, item.id, { purchased: !item.purchased })
      load()
    } catch (err) {
      toast.error(err.message || 'Failed to update item.')
    }
  }

  async function handleSaveItem(data) {
    setSaving(true)
    try {
      if (editingItem) {
        await updateGroceryItem(token, editingItem.id, data)
        toast.success('Item updated.')
      } else {
        await addGroceryItem(token, list.id, data)
        toast.success('Item added.')
      }
      setItemFormOpen(false)
      setEditingItem(null)
      load()
      onChanged?.()
    } catch (err) {
      toast.error(err.message || 'Failed to save item.')
    } finally {
      setSaving(false)
    }
  }

  async function handleDeleteItem() {
    try {
      await deleteGroceryItem(token, confirmDeleteItem.id)
      toast.success('Item removed.')
      setConfirmDeleteItem(null)
      load()
      onChanged?.()
    } catch (err) {
      toast.error(err.message || 'Failed to remove item.')
    }
  }

  async function handleComplete(convertToExpense) {
    setCompleting(true)
    try {
      await completeGroceryList(token, list.id, convertToExpense)
      toast.success(convertToExpense ? 'List completed and added as an expense.' : 'List marked completed.')
      setConfirmComplete(false)
      onChanged?.()
      onClose()
    } catch (err) {
      toast.error(err.message || 'Failed to complete list.')
    } finally {
      setCompleting(false)
    }
  }

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        title={list?.title}
        size="lg"
        footer={
          !isCompleted && (
            <>
              <Button variant="ghost" onClick={onClose}>Close</Button>
              <Button variant="primary" icon={<FiCheckCircle />} onClick={() => setConfirmComplete(true)} disabled={items.length === 0}>
                Mark as Completed
              </Button>
            </>
          )
        }
      >
        <div className="grocery-detail-summary">
          <div>
            <span className="text-tertiary">Shopping Progress</span>
            <strong>{purchasedCount} / {items.length} purchased</strong>
          </div>
          <div>
            <span className="text-tertiary">Estimated Total</span>
            <strong>{formatCurrency(estimatedTotal, currency)}</strong>
          </div>
          <div>
            <span className="text-tertiary">Actual Total</span>
            <strong>{formatCurrency(actualTotal, currency)}</strong>
          </div>
          <div>
            <span className="text-tertiary">Difference</span>
            <strong className={actualTotal > estimatedTotal ? 'diff-over' : 'diff-under'}>
              {formatCurrency(actualTotal - estimatedTotal, currency)}
            </strong>
          </div>
        </div>

        {!isCompleted && (
          <Button size="sm" icon={<FiPlus />} onClick={() => { setEditingItem(null); setItemFormOpen(true) }} className="grocery-detail-add-btn">
            Add Item
          </Button>
        )}

        {loading ? (
          <Spinner />
        ) : items.length === 0 ? (
          <EmptyState icon={<FiCheckCircle />} title="No items yet" message="Add the things you need to buy." />
        ) : (
          <ul className="grocery-item-list">
            {items.map((item) => (
              <li key={item.id} className={item.purchased ? 'grocery-item-purchased' : ''}>
                <label className="grocery-item-checkbox">
                  <input
                    type="checkbox"
                    checked={item.purchased}
                    disabled={isCompleted}
                    onChange={() => handleTogglePurchased(item)}
                  />
                </label>
                <div className="grocery-item-info">
                  <strong>{item.item_name}</strong>
                  <span className="text-tertiary">{item.quantity} {item.unit}{item.notes ? ` · ${item.notes}` : ''}</span>
                </div>
                <div className="grocery-item-price">
                  {formatCurrency(item.estimated_price, currency)}
                </div>
                {!isCompleted && (
                  <div className="flex gap-1">
                    <Button variant="ghost" size="sm" icon={<FiEdit2 />} onClick={() => { setEditingItem(item); setItemFormOpen(true) }} />
                    <Button variant="ghost" size="sm" icon={<FiTrash2 />} onClick={() => setConfirmDeleteItem(item)} />
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </Modal>

      <GroceryItemForm
        open={itemFormOpen}
        onClose={() => { setItemFormOpen(false); setEditingItem(null) }}
        onSubmit={handleSaveItem}
        initial={editingItem}
        saving={saving}
      />

      <ConfirmDialog
        open={!!confirmDeleteItem}
        onClose={() => setConfirmDeleteItem(null)}
        onConfirm={handleDeleteItem}
        title="Remove this item?"
        message={`Remove "${confirmDeleteItem?.item_name}" from the list?`}
        confirmLabel="Remove"
        danger
      />

      <Modal
        open={confirmComplete}
        onClose={() => setConfirmComplete(false)}
        title="Complete this shopping list?"
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => handleComplete(false)} loading={completing}>Just Mark Complete</Button>
            <Button variant="primary" onClick={() => handleComplete(true)} loading={completing}>
              Convert to Expense
            </Button>
          </>
        }
      >
        <p>
          Would you like to convert this shopping list into a Grocery expense entry of{' '}
          <strong>{formatCurrency(actualTotal || estimatedTotal, currency)}</strong>?
        </p>
      </Modal>
    </>
  )
}
