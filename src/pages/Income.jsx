import { useState, useEffect, useCallback } from 'react'
import toast from 'react-hot-toast'
import { FiPlus, FiEdit2, FiTrash2, FiArrowDownCircle } from 'react-icons/fi'
import PageHeader from '../components/common/PageHeader'
import Button from '../components/common/Button'
import Card from '../components/common/Card'
import Table from '../components/common/Table'
import Pagination from '../components/common/Pagination'
import EmptyState from '../components/common/EmptyState'
import ConfirmDialog from '../components/common/ConfirmDialog'
import SearchFilterBar from '../components/common/SearchFilterBar'
import MonthSwitcher from '../components/common/MonthSwitcher'
import TransactionForm from '../components/forms/TransactionForm'
import { useAuth } from '../context/AuthContext'
import { useAppData } from '../context/AppDataContext'
import {
  listIncomes, addIncome, updateIncome, deleteIncome, INCOME_CATEGORIES,
} from '../services/supabase/transactionService'
import { formatCurrency, formatDate, firstOfMonth } from '../utils/format'

const PAGE_SIZE = 10

export default function Income() {
  const { user } = useAuth()
  const { profile } = useAppData()
  const currency = profile?.preferred_currency || 'PKR'

  const [month, setMonth] = useState(firstOfMonth())
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const [page, setPage] = useState(1)
  const [rows, setRows] = useState([])
  const [totalCount, setTotalCount] = useState(0)
  const [loading, setLoading] = useState(true)

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [saving, setSaving] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const load = useCallback(async () => {
    if (!user?.token) return
    setLoading(true)
    try {
      const { rows, totalCount } = await listIncomes(user.token, {
        search: search || undefined, category: category || undefined, month, page, pageSize: PAGE_SIZE,
      })
      setRows(rows)
      setTotalCount(totalCount)
    } catch (err) {
      toast.error(err.message || 'Failed to load income records.')
    } finally {
      setLoading(false)
    }
  }, [user?.token, search, category, month, page])

  useEffect(() => { load() }, [load])
  useEffect(() => { setPage(1) }, [search, category, month])

  async function handleSave(data) {
    setSaving(true)
    try {
      if (editing) {
        await updateIncome(user.token, editing.id, data)
        toast.success('Income updated.')
      } else {
        await addIncome(user.token, data)
        toast.success('Income added.')
      }
      setFormOpen(false)
      setEditing(null)
      load()
    } catch (err) {
      toast.error(err.message || 'Failed to save income.')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete() {
    setDeleting(true)
    try {
      await deleteIncome(user.token, confirmDelete.id)
      toast.success('Income deleted.')
      setConfirmDelete(null)
      load()
    } catch (err) {
      toast.error(err.message || 'Failed to delete income.')
    } finally {
      setDeleting(false)
    }
  }

  const columns = [
    { key: 'category', header: 'Category', render: (r) => <span className="pill pill-success">{r.category}</span> },
    { key: 'amount', header: 'Amount', render: (r) => formatCurrency(r.amount, currency) },
    { key: 'income_date', header: 'Date', render: (r) => formatDate(r.income_date) },
    { key: 'note', header: 'Note', render: (r) => r.note || <span className="text-tertiary">—</span> },
    {
      key: 'actions', header: '', align: 'right',
      render: (r) => (
        <div className="flex gap-2" style={{ justifyContent: 'flex-end' }}>
          <Button variant="ghost" size="sm" icon={<FiEdit2 />} onClick={() => { setEditing({
            id: r.id, amount: r.amount, category: r.category, date: r.income_date, note: r.note,
          }); setFormOpen(true) }} />
          <Button variant="ghost" size="sm" icon={<FiTrash2 />} onClick={() => setConfirmDelete(r)} />
        </div>
      ),
    },
  ]

  return (
    <div>
      <PageHeader
        title="Income"
        subtitle="Every rupee coming in, from salary to side gigs."
        action={(
          <>
            <MonthSwitcher month={month} onChange={setMonth} />
            <Button icon={<FiPlus />} onClick={() => { setEditing(null); setFormOpen(true) }}>Add Income</Button>
          </>
        )}
      />

      <Card>
        <SearchFilterBar
          search={search} onSearchChange={setSearch}
          category={category} onCategoryChange={setCategory}
          categories={INCOME_CATEGORIES}
          placeholder="Search by note…"
        />
        <Table
          columns={columns}
          rows={rows}
          loading={loading}
          emptyState={
            <EmptyState
              icon={<FiArrowDownCircle />}
              title="No income recorded for this month"
              message="Add your salary, freelance payments, or any other income source."
              action={<Button icon={<FiPlus />} onClick={() => setFormOpen(true)}>Add Income</Button>}
            />
          }
        />
        <Pagination page={page} pageSize={PAGE_SIZE} totalCount={totalCount} onPageChange={setPage} />
      </Card>

      <TransactionForm
        open={formOpen}
        onClose={() => { setFormOpen(false); setEditing(null) }}
        onSubmit={handleSave}
        categories={INCOME_CATEGORIES}
        initial={editing}
        title={editing ? 'Edit Income' : 'Add Income'}
        saving={saving}
      />

      <ConfirmDialog
        open={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        onConfirm={handleDelete}
        title="Delete this income record?"
        message={`This will permanently remove this ${confirmDelete?.category} entry of ${formatCurrency(confirmDelete?.amount, currency)}.`}
        confirmLabel="Delete"
        danger
        loading={deleting}
      />
    </div>
  )
}
