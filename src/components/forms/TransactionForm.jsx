import { useState, useEffect } from 'react'
import { FormField, Input, Select, Textarea } from '../common/Input'
import Button from '../common/Button'
import Modal from '../common/Modal'

export default function TransactionForm({
  open, onClose, onSubmit, categories, initial, title, saving,
}) {
  const [amount, setAmount] = useState('')
  const [category, setCategory] = useState(categories[0])
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [note, setNote] = useState('')
  const [errors, setErrors] = useState({})

  useEffect(() => {
    if (open) {
      setAmount(initial?.amount ?? '')
      setCategory(initial?.category ?? categories[0])
      setDate(initial?.date ?? new Date().toISOString().slice(0, 10))
      setNote(initial?.note ?? '')
      setErrors({})
    }
  }, [open, initial, categories])

  function validate() {
    const e = {}
    if (!amount || Number(amount) <= 0) e.amount = 'Enter an amount greater than 0.'
    if (!category) e.category = 'Choose a category.'
    if (!date) e.date = 'Choose a date.'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  function handleSubmit(ev) {
    ev.preventDefault()
    if (!validate()) return
    onSubmit({ amount: Number(amount), category, date, note: note || null })
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button onClick={handleSubmit} loading={saving}>Save</Button>
        </>
      }
    >
      <form onSubmit={handleSubmit}>
        <FormField label="Amount" error={errors.amount} required>
          <Input
            type="number" min="0" step="0.01" placeholder="0.00"
            value={amount} onChange={(e) => setAmount(e.target.value)}
          />
        </FormField>
        <FormField label="Category" error={errors.category} required>
          <Select value={category} onChange={(e) => setCategory(e.target.value)}>
            {categories.map((c) => <option key={c} value={c}>{c}</option>)}
          </Select>
        </FormField>
        <FormField label="Date" error={errors.date} required>
          <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </FormField>
        <FormField label="Note" hint="Optional">
          <Textarea placeholder="Add a note…" value={note} onChange={(e) => setNote(e.target.value)} />
        </FormField>
      </form>
    </Modal>
  )
}
