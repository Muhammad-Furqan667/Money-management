import { useState, useEffect } from 'react'
import { FormField, Input } from '../common/Input'
import Button from '../common/Button'
import Modal from '../common/Modal'

export default function OvertimeForm({ open, onClose, onSubmit, initial, saving }) {
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [hours, setHours] = useState('')
  const [reason, setReason] = useState('')
  const [errors, setErrors] = useState({})

  useEffect(() => {
    if (open) {
      setDate(initial?.date ?? new Date().toISOString().slice(0, 10))
      setHours(initial?.hours ?? '')
      setReason(initial?.reason ?? '')
      setErrors({})
    }
  }, [open, initial])

  function validate() {
    const e = {}
    if (!hours || Number(hours) <= 0) e.hours = 'Enter the extra hours worked.'
    if (!date) e.date = 'Choose a date.'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  function handleSubmit(ev) {
    ev.preventDefault()
    if (!validate()) return
    onSubmit({ date, hours: Number(hours), reason: reason || null })
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial ? 'Edit Overtime Entry' : 'Add Overtime Entry'}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button onClick={handleSubmit} loading={saving}>Save</Button>
        </>
      }
    >
      <form onSubmit={handleSubmit}>
        <FormField label="Date" error={errors.date} required>
          <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </FormField>
        <FormField label="Extra Hours" error={errors.hours} required>
          <Input type="number" min="0" step="0.5" placeholder="e.g. 3" value={hours} onChange={(e) => setHours(e.target.value)} />
        </FormField>
        <FormField label="Reason" hint="Optional">
          <Input placeholder="e.g. Month-end closing" value={reason} onChange={(e) => setReason(e.target.value)} />
        </FormField>
      </form>
    </Modal>
  )
}
