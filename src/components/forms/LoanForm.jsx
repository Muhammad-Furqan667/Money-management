import { useState, useEffect } from 'react'
import { FormField, Input, Textarea } from '../common/Input'
import Button from '../common/Button'
import Modal from '../common/Modal'

export default function LoanForm({ open, onClose, onSubmit, saving, kind }) {
  const [person, setPerson] = useState('')
  const [phone, setPhone] = useState('')
  const [amount, setAmount] = useState('')
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [due, setDue] = useState('')
  const [reason, setReason] = useState('')
  const [notes, setNotes] = useState('')
  const [errors, setErrors] = useState({})

  useEffect(() => {
    if (open) {
      setPerson(''); setPhone(''); setAmount('')
      setDate(new Date().toISOString().slice(0, 10))
      setDue(''); setReason(''); setNotes(''); setErrors({})
    }
  }, [open])

  function validate() {
    const e = {}
    if (!person.trim()) e.person = 'Enter the person\'s name.'
    if (!amount || Number(amount) <= 0) e.amount = 'Enter an amount greater than 0.'
    if (!date) e.date = 'Choose a date.'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  function handleSubmit(ev) {
    ev.preventDefault()
    if (!validate()) return
    onSubmit({ person: person.trim(), phone: phone || null, amount: Number(amount), date, due: due || null, reason: reason || null, notes: notes || null })
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={kind === 'lent' ? 'Record Money Lent' : 'Record Money Borrowed'}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button onClick={handleSubmit} loading={saving}>Save</Button>
        </>
      }
    >
      <form onSubmit={handleSubmit}>
        <FormField label="Person's Name" error={errors.person} required>
          <Input placeholder="e.g. Ahmed Khan" value={person} onChange={(e) => setPerson(e.target.value)} />
        </FormField>
        <FormField label="Phone Number" hint="Optional">
          <Input placeholder="03xx-xxxxxxx" value={phone} onChange={(e) => setPhone(e.target.value)} />
        </FormField>
        <div className="flex gap-3">
          <FormField label="Amount" error={errors.amount} required>
            <Input type="number" min="0" step="0.01" placeholder="0.00" value={amount} onChange={(e) => setAmount(e.target.value)} />
          </FormField>
          <FormField label="Date" error={errors.date} required>
            <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </FormField>
        </div>
        <FormField label="Due Date" hint="Optional">
          <Input type="date" value={due} onChange={(e) => setDue(e.target.value)} />
        </FormField>
        <FormField label="Reason" hint="Optional">
          <Input placeholder="e.g. Emergency, wedding expenses" value={reason} onChange={(e) => setReason(e.target.value)} />
        </FormField>
        <FormField label="Notes" hint="Optional">
          <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} />
        </FormField>
      </form>
    </Modal>
  )
}
