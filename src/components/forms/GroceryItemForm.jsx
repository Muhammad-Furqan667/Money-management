import { useState, useEffect } from 'react'
import { FormField, Input, Select, Textarea } from '../common/Input'
import Button from '../common/Button'
import Modal from '../common/Modal'
import { GROCERY_UNITS } from '../../services/supabase/groceryService'

export default function GroceryItemForm({ open, onClose, onSubmit, initial, saving }) {
  const [name, setName] = useState('')
  const [qty, setQty] = useState('1')
  const [unit, setUnit] = useState('pieces')
  const [estimated, setEstimated] = useState('')
  const [notes, setNotes] = useState('')
  const [errors, setErrors] = useState({})

  useEffect(() => {
    if (open) {
      setName(initial?.item_name ?? '')
      setQty(initial?.quantity ?? '1')
      setUnit(initial?.unit ?? 'pieces')
      setEstimated(initial?.estimated_price ?? '')
      setNotes(initial?.notes ?? '')
      setErrors({})
    }
  }, [open, initial])

  function validate() {
    const e = {}
    if (!name.trim()) e.name = 'Enter an item name.'
    if (!qty || Number(qty) <= 0) e.qty = 'Enter a quantity greater than 0.'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  function handleSubmit(ev) {
    ev.preventDefault()
    if (!validate()) return
    onSubmit({ name: name.trim(), qty: Number(qty), unit, estimated: Number(estimated) || 0, notes: notes || null })
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial ? 'Edit Item' : 'Add Item'}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button onClick={handleSubmit} loading={saving}>Save</Button>
        </>
      }
    >
      <form onSubmit={handleSubmit}>
        <FormField label="Item Name" error={errors.name} required>
          <Input placeholder="e.g. Basmati Rice" value={name} onChange={(e) => setName(e.target.value)} />
        </FormField>
        <div className="flex gap-3">
          <FormField label="Quantity" error={errors.qty} required>
            <Input type="number" min="0" step="0.1" value={qty} onChange={(e) => setQty(e.target.value)} />
          </FormField>
          <FormField label="Unit" required>
            <Select value={unit} onChange={(e) => setUnit(e.target.value)}>
              {GROCERY_UNITS.map((u) => <option key={u} value={u}>{u}</option>)}
            </Select>
          </FormField>
        </div>
        <FormField label="Estimated Price" hint="Per unit total, optional">
          <Input type="number" min="0" step="0.01" placeholder="0.00" value={estimated} onChange={(e) => setEstimated(e.target.value)} />
        </FormField>
        <FormField label="Notes" hint="Optional">
          <Textarea placeholder="e.g. Get the 5kg bag" value={notes} onChange={(e) => setNotes(e.target.value)} />
        </FormField>
      </form>
    </Modal>
  )
}
