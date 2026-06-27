import { useState, useEffect } from 'react'
import { FormField, Input, Select } from '../common/Input'
import Button from '../common/Button'
import Modal from '../common/Modal'
import { EXPENSE_CATEGORIES } from '../../services/supabase/transactionService'

export default function BudgetForm({ open, onClose, onSubmit, saving, existingCategories }) {
  const [category, setCategory] = useState(EXPENSE_CATEGORIES[0])
  const [limit, setLimit] = useState('')
  const [errors, setErrors] = useState({})

  useEffect(() => {
    if (open) {
      setCategory(EXPENSE_CATEGORIES.find((c) => !existingCategories?.includes(c)) || EXPENSE_CATEGORIES[0])
      setLimit('')
      setErrors({})
    }
  }, [open, existingCategories])

  function validate() {
    const e = {}
    if (!limit || Number(limit) <= 0) e.limit = 'Enter a budget amount greater than 0.'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  function handleSubmit(ev) {
    ev.preventDefault()
    if (!validate()) return
    onSubmit({ category, limit: Number(limit) })
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Set Monthly Budget"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button onClick={handleSubmit} loading={saving}>Save Budget</Button>
        </>
      }
    >
      <form onSubmit={handleSubmit}>
        <FormField label="Category" required>
          <Select value={category} onChange={(e) => setCategory(e.target.value)}>
            {EXPENSE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </Select>
        </FormField>
        <FormField label="Monthly Limit" error={errors.limit} required>
          <Input type="number" min="0" step="0.01" placeholder="e.g. 15000" value={limit} onChange={(e) => setLimit(e.target.value)} />
        </FormField>
      </form>
    </Modal>
  )
}
