import { useState, useEffect, useCallback } from 'react'
import toast from 'react-hot-toast'
import { FiPlus, FiEdit2, FiTrash2, FiClock } from 'react-icons/fi'
import PageHeader from '../components/common/PageHeader'
import Button from '../components/common/Button'
import Card, { StatCard } from '../components/common/Card'
import Table from '../components/common/Table'
import Pagination from '../components/common/Pagination'
import EmptyState from '../components/common/EmptyState'
import ConfirmDialog from '../components/common/ConfirmDialog'
import MonthSwitcher from '../components/common/MonthSwitcher'
import OvertimeForm from '../components/forms/OvertimeForm'
import { useAuth } from '../context/AuthContext'
import { useAppData } from '../context/AppDataContext'
import {
  listOvertime, addOvertime, updateOvertime, deleteOvertime, getOvertimeSummary,
} from '../services/supabase/budgetOvertimeService'
import { formatCurrency, formatDate, firstOfMonth } from '../utils/format'
import './Overtime.css'

const PAGE_SIZE = 10

export default function Overtime() {
  const { user } = useAuth()
  const { profile } = useAppData()
  const currency = profile?.preferred_currency || 'PKR'

  const [month, setMonth] = useState(firstOfMonth())
  const [page, setPage] = useState(1)
  const [rows, setRows] = useState([])
  const [totalCount, setTotalCount] = useState(0)
  const [summary, setSummary] = useState(null)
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
      const [list, sum] = await Promise.all([
        listOvertime(user.token, { month, page, pageSize: PAGE_SIZE }),
        getOvertimeSummary(user.token, month),
      ])
      setRows(list.rows)
      setTotalCount(list.totalCount)
      setSummary(sum)
    } catch (err) {
      toast.error(err.message || 'Failed to load overtime data.')
    } finally {
      setLoading(false)
    }
  }, [user?.token, month, page])

  useEffect(() => { load() }, [load])
  useEffect(() => { setPage(1) }, [month])

  async function handleSave(data) {
    setSaving(true)
    try {
      if (editing) {
        await updateOvertime(user.token, editing.id, data)
        toast.success('Overtime entry updated.')
      } else {
        await addOvertime(user.token, data)
        toast.success('Overtime entry added.')
      }
      setFormOpen(false)
      setEditing(null)
      load()
    } catch (err) {
      toast.error(err.message || 'Failed to save overtime entry.')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete() {
    setDeleting(true)
    try {
      await deleteOvertime(user.token, confirmDelete.id)
      toast.success('Overtime entry deleted.')
      setConfirmDelete(null)
      load()
    } catch (err) {
      toast.error(err.message || 'Failed to delete overtime entry.')
    } finally {
      setDeleting(false)
    }
  }

  const columns = [
    { key: 'entry_date', header: 'Date', render: (r) => formatDate(r.entry_date) },
    { key: 'extra_hours', header: 'Hours', render: (r) => `${r.extra_hours} hrs` },
    { key: 'hourly_rate_snapshot', header: 'Rate Used', render: (r) => formatCurrency(r.hourly_rate_snapshot, currency) },
    { key: 'earnings', header: 'Earnings', render: (r) => formatCurrency(r.earnings, currency) },
    { key: 'reason', header: 'Reason', render: (r) => r.reason || <span className="text-tertiary">—</span> },
    {
      key: 'actions', header: '', align: 'right',
      render: (r) => (
        <div className="flex gap-2" style={{ justifyContent: 'flex-end' }}>
          <Button variant="ghost" size="sm" icon={<FiEdit2 />} onClick={() => { setEditing({
            id: r.id, date: r.entry_date, hours: r.extra_hours, reason: r.reason,
          }); setFormOpen(true) }} />
          <Button variant="ghost" size="sm" icon={<FiTrash2 />} onClick={() => setConfirmDelete(r)} />
        </div>
      ),
    },
  ]

  return (
    <div>
      <PageHeader
        title="Overtime Tracker"
        subtitle="Log extra hours and watch your overtime earnings add up."
        action={(
          <>
            <MonthSwitcher month={month} onChange={setMonth} />
            <Button icon={<FiPlus />} onClick={() => { setEditing(null); setFormOpen(true) }}>Add Entry</Button>
          </>
        )}
      />

      {profile && !profile.overtime_rate ? (
        <Card className="overtime-rate-banner">
          <FiClock />
          <span>You haven't set an overtime pay rate yet. Set it in Settings to calculate earnings automatically.</span>
        </Card>
      ) : null}

      <div className="overtime-stats-grid">
        <StatCard icon={<FiClock />} label="Total Hours (Lifetime)" value={`${summary?.lifetime_hours || 0} hrs`} accent="warning" />
        <StatCard icon={<FiClock />} label="Total Earnings (Lifetime)" value={formatCurrency(summary?.lifetime_earnings, currency)} accent="success" />
        <StatCard icon={<FiClock />} label="This Year" value={`${summary?.yearly_hours || 0} hrs · ${formatCurrency(summary?.yearly_earnings, currency)}`} accent="info" />
        <StatCard icon={<FiClock />} label="This Month" value={`${summary?.monthly_hours || 0} hrs · ${formatCurrency(summary?.monthly_earnings, currency)}`} accent="brand" />
      </div>

      <Card>
        <Table
          columns={columns}
          rows={rows}
          loading={loading}
          emptyState={
            <EmptyState
              icon={<FiClock />}
              title="No overtime logged for this month"
              message="Add the extra hours you've worked to track your overtime earnings."
              action={<Button icon={<FiPlus />} onClick={() => setFormOpen(true)}>Add Entry</Button>}
            />
          }
        />
        <Pagination page={page} pageSize={PAGE_SIZE} totalCount={totalCount} onPageChange={setPage} />
      </Card>

      <OvertimeForm
        open={formOpen}
        onClose={() => { setFormOpen(false); setEditing(null) }}
        onSubmit={handleSave}
        initial={editing}
        saving={saving}
      />

      <ConfirmDialog
        open={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        onConfirm={handleDelete}
        title="Delete this overtime entry?"
        message="This will permanently remove this overtime record."
        confirmLabel="Delete"
        danger
        loading={deleting}
      />
    </div>
  )
}
