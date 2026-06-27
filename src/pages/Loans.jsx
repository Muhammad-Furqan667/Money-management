import { useState, useEffect, useCallback } from 'react'
import toast from 'react-hot-toast'
import { FiPlus, FiTrash2, FiClock, FiUsers } from 'react-icons/fi'
import PageHeader from '../components/common/PageHeader'
import Button from '../components/common/Button'
import Card from '../components/common/Card'
import Table from '../components/common/Table'
import EmptyState from '../components/common/EmptyState'
import ConfirmDialog from '../components/common/ConfirmDialog'
import { Select, Input } from '../components/common/Input'
import LoanForm from '../components/forms/LoanForm'
import LoanPaymentModal from '../components/loans/LoanPaymentModal'
import { useAuth } from '../context/AuthContext'
import { useAppData } from '../context/AppDataContext'
import {
  listLoansGiven, addLoanGiven, deleteLoanGiven,
  listLoansTaken, addLoanTaken, deleteLoanTaken,
} from '../services/supabase/loanService'
import { formatCurrency, formatDate } from '../utils/format'
import './Loans.css'

const STATUS_PILL = {
  Pending: 'pill-neutral',
  'Partially Returned': 'pill-warning',
  'Partially Paid': 'pill-warning',
  Completed: 'pill-success',
}

export default function Loans() {
  const { user } = useAuth()
  const { profile } = useAppData()
  const currency = profile?.preferred_currency || 'PKR'

  const [kind, setKind] = useState('lent') // 'lent' | 'borrowed'
  const [status, setStatus] = useState('')
  const [search, setSearch] = useState('')
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)

  const [formOpen, setFormOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(null)
  const [paymentModalLoan, setPaymentModalLoan] = useState(null)

  const load = useCallback(async () => {
    if (!user?.token) return
    setLoading(true)
    try {
      const listFn = kind === 'lent' ? listLoansGiven : listLoansTaken
      const data = await listFn(user.token, { status: status || undefined, search: search || undefined })
      setRows(data)
    } catch (err) {
      toast.error(err.message || 'Failed to load loans.')
    } finally {
      setLoading(false)
    }
  }, [user?.token, kind, status, search])

  useEffect(() => { load() }, [load])
  useEffect(() => { setStatus('') }, [kind])

  async function handleSave(data) {
    setSaving(true)
    try {
      const addFn = kind === 'lent' ? addLoanGiven : addLoanTaken
      await addFn(user.token, data)
      toast.success(kind === 'lent' ? 'Loan recorded.' : 'Borrowing recorded.')
      setFormOpen(false)
      load()
    } catch (err) {
      toast.error(err.message || 'Failed to save record.')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete() {
    try {
      const deleteFn = kind === 'lent' ? deleteLoanGiven : deleteLoanTaken
      await deleteFn(user.token, confirmDelete.id)
      toast.success('Record deleted.')
      setConfirmDelete(null)
      load()
    } catch (err) {
      toast.error(err.message || 'Failed to delete record.')
    }
  }

  const statusOptions = kind === 'lent'
    ? ['Pending', 'Partially Returned', 'Completed']
    : ['Pending', 'Partially Paid', 'Completed']

  const columns = [
    { key: 'person_name', header: 'Person', render: (r) => (
      <div>
        <strong>{r.person_name}</strong>
        {r.phone_number && <div className="text-tertiary" style={{ fontSize: 'var(--font-size-xs)' }}>{r.phone_number}</div>}
      </div>
    ) },
    { key: 'amount', header: 'Amount', render: (r) => formatCurrency(r.amount, currency) },
    { key: 'remaining', header: 'Remaining', render: (r) => formatCurrency(r.remaining, currency) },
    { key: 'due_date', header: 'Due Date', render: (r) => formatDate(r.due_date) },
    { key: 'status', header: 'Status', render: (r) => <span className={`pill ${STATUS_PILL[r.status]}`}>{r.status}</span> },
    {
      key: 'actions', header: '', align: 'right',
      render: (r) => (
        <div className="flex gap-2" style={{ justifyContent: 'flex-end' }}>
          <Button variant="secondary" size="sm" icon={<FiClock />} onClick={() => setPaymentModalLoan(r)}>
            Payments
          </Button>
          <Button variant="ghost" size="sm" icon={<FiTrash2 />} onClick={() => setConfirmDelete(r)} />
        </div>
      ),
    },
  ]

  return (
    <div>
      <PageHeader
        title="Loans & Borrowing"
        subtitle="Keep track of money you've lent out and money you owe."
        action={<Button icon={<FiPlus />} onClick={() => setFormOpen(true)}>
          {kind === 'lent' ? 'Record Money Lent' : 'Record Money Borrowed'}
        </Button>}
      />

      <div className="loans-tabs">
        <button className={kind === 'lent' ? 'loans-tab-active' : ''} onClick={() => setKind('lent')}>Money Lent</button>
        <button className={kind === 'borrowed' ? 'loans-tab-active' : ''} onClick={() => setKind('borrowed')}>Money Borrowed</button>
      </div>

      <Card>
        <div className="search-filter-bar">
          <div className="search-filter-search">
            <Input placeholder="Search by name…" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <Select value={status} onChange={(e) => setStatus(e.target.value)} className="search-filter-select">
            <option value="">All Statuses</option>
            {statusOptions.map((s) => <option key={s} value={s}>{s}</option>)}
          </Select>
        </div>

        <Table
          columns={columns}
          rows={rows}
          loading={loading}
          emptyState={
            <EmptyState
              icon={<FiUsers />}
              title={kind === 'lent' ? 'No money lent yet' : 'No money borrowed yet'}
              message={kind === 'lent'
                ? 'Record money you\'ve lent to friends or family to track repayments.'
                : 'Record money you\'ve borrowed to keep track of what you owe.'}
              action={<Button icon={<FiPlus />} onClick={() => setFormOpen(true)}>Add Record</Button>}
            />
          }
        />
      </Card>

      <LoanForm open={formOpen} onClose={() => setFormOpen(false)} onSubmit={handleSave} saving={saving} kind={kind} />

      <LoanPaymentModal
        open={!!paymentModalLoan}
        onClose={() => setPaymentModalLoan(null)}
        loan={paymentModalLoan}
        kind={kind}
        token={user?.token}
        currency={currency}
        onChanged={load}
      />

      <ConfirmDialog
        open={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        onConfirm={handleDelete}
        title="Delete this record?"
        message={`This will permanently delete the record for ${confirmDelete?.person_name} and its payment history.`}
        confirmLabel="Delete"
        danger
      />
    </div>
  )
}
