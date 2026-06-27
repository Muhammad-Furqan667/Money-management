import { useState, useEffect, useCallback } from 'react'
import toast from 'react-hot-toast'
import Modal from '../common/Modal'
import Button from '../common/Button'
import { FormField, Input } from '../common/Input'
import Spinner from '../common/Spinner'
import EmptyState from '../common/EmptyState'
import { FiClock } from 'react-icons/fi'
import { formatCurrency, formatDate } from '../../utils/format'
import {
  addLoanGivenPayment, getLoanGivenPayments, addLoanTakenPayment, getLoanTakenPayments,
} from '../../services/supabase/loanService'

export default function LoanPaymentModal({ open, onClose, loan, kind, token, currency, onChanged }) {
  const [payments, setPayments] = useState([])
  const [loading, setLoading] = useState(true)
  const [amount, setAmount] = useState('')
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    if (!loan || !token) return
    setLoading(true)
    try {
      const getFn = kind === 'lent' ? getLoanGivenPayments : getLoanTakenPayments
      const data = await getFn(token, loan.id)
      setPayments(data)
    } catch (err) {
      toast.error(err.message || 'Failed to load payment history.')
    } finally {
      setLoading(false)
    }
  }, [loan, token, kind])

  useEffect(() => {
    if (open) {
      setAmount('')
      setDate(new Date().toISOString().slice(0, 10))
      setError('')
      load()
    }
  }, [open, load])

  async function handleAddPayment(ev) {
    ev.preventDefault()
    if (!amount || Number(amount) <= 0) {
      setError('Enter an amount greater than 0.')
      return
    }
    if (Number(amount) > Number(loan.remaining)) {
      setError(`Amount cannot exceed the remaining balance of ${formatCurrency(loan.remaining, currency)}.`)
      return
    }
    setSaving(true)
    try {
      const addFn = kind === 'lent' ? addLoanGivenPayment : addLoanTakenPayment
      await addFn(token, loan.id, { amount: Number(amount), date })
      toast.success('Payment recorded.')
      setAmount('')
      load()
      onChanged?.()
    } catch (err) {
      toast.error(err.message || 'Failed to record payment.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal open={open} onClose={onClose} title={`Payment History — ${loan?.person_name || ''}`} size="md">
      <div className="loan-payment-summary">
        <div><span className="text-tertiary">Total</span><strong>{formatCurrency(loan?.amount, currency)}</strong></div>
        <div><span className="text-tertiary">Paid</span><strong>{formatCurrency(loan?.total_paid, currency)}</strong></div>
        <div><span className="text-tertiary">Remaining</span><strong>{formatCurrency(loan?.remaining, currency)}</strong></div>
      </div>

      {Number(loan?.remaining) > 0 && (
        <form onSubmit={handleAddPayment} className="loan-payment-form">
          <FormField label={kind === 'lent' ? 'Record a Return' : 'Record a Payment'} error={error}>
            <div className="flex gap-2">
              <Input type="number" min="0" step="0.01" placeholder="Amount" value={amount} onChange={(e) => setAmount(e.target.value)} />
              <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} style={{ maxWidth: 160 }} />
              <Button type="submit" loading={saving}>Add</Button>
            </div>
          </FormField>
        </form>
      )}

      {loading ? (
        <Spinner />
      ) : payments.length === 0 ? (
        <EmptyState icon={<FiClock />} title="No payments yet" message="Payment history will appear here." />
      ) : (
        <ul className="loan-payment-list">
          {payments.map((p) => (
            <li key={p.id}>
              <span>{formatDate(p.payment_date)}</span>
              <strong>{formatCurrency(p.amount, currency)}</strong>
            </li>
          ))}
        </ul>
      )}
    </Modal>
  )
}
