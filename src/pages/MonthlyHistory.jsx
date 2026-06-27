import { useState, useEffect, useCallback } from 'react'
import toast from 'react-hot-toast'
import { FiCalendar, FiRefreshCw } from 'react-icons/fi'
import PageHeader from '../components/common/PageHeader'
import Card from '../components/common/Card'
import Table from '../components/common/Table'
import EmptyState from '../components/common/EmptyState'
import Button from '../components/common/Button'
import { useAuth } from '../context/AuthContext'
import { useAppData } from '../context/AppDataContext'
import { listMonthlyHistory, snapshotMonth } from '../services/supabase/appService'
import { formatCurrency, monthLabel, firstOfMonth } from '../utils/format'

export default function MonthlyHistory() {
  const { user } = useAuth()
  const { profile } = useAppData()
  const currency = profile?.preferred_currency || 'PKR'

  const [records, setRecords] = useState([])
  const [loading, setLoading] = useState(true)
  const [snapshotting, setSnapshotting] = useState(false)

  const load = useCallback(async () => {
    if (!user?.token) return
    setLoading(true)
    try {
      const data = await listMonthlyHistory(user.token)
      setRecords(data)
    } catch (err) {
      toast.error(err.message || 'Failed to load monthly history.')
    } finally {
      setLoading(false)
    }
  }, [user?.token])

  useEffect(() => { load() }, [load])

  async function handleSnapshotCurrentMonth() {
    setSnapshotting(true)
    try {
      await snapshotMonth(user.token, firstOfMonth())
      toast.success('This month has been saved to history.')
      load()
    } catch (err) {
      toast.error(err.message || 'Failed to save snapshot.')
    } finally {
      setSnapshotting(false)
    }
  }

  const columns = [
    { key: 'month', header: 'Month', render: (r) => monthLabel(r.month) },
    { key: 'total_income', header: 'Income', render: (r) => formatCurrency(r.total_income, currency) },
    { key: 'total_expenses', header: 'Expenses', render: (r) => formatCurrency(r.total_expenses, currency) },
    { key: 'total_savings', header: 'Savings', render: (r) => formatCurrency(r.total_savings, currency) },
    { key: 'total_overtime_hours', header: 'OT Hours', render: (r) => `${r.total_overtime_hours} hrs` },
    { key: 'total_overtime_earnings', header: 'OT Earnings', render: (r) => formatCurrency(r.total_overtime_earnings, currency) },
  ]

  return (
    <div>
      <PageHeader
        title="Monthly History"
        subtitle="A permanent record of every month — nothing is ever deleted automatically."
        action={
          <Button variant="secondary" icon={<FiRefreshCw />} onClick={handleSnapshotCurrentMonth} loading={snapshotting}>
            Save This Month to History
          </Button>
        }
      />
      <Card>
        <Table
          columns={columns}
          rows={records}
          loading={loading}
          emptyState={
            <EmptyState
              icon={<FiCalendar />}
              title="No history saved yet"
              message="Save the current month to start building your permanent monthly archive."
              action={<Button icon={<FiRefreshCw />} onClick={handleSnapshotCurrentMonth} loading={snapshotting}>Save This Month</Button>}
            />
          }
        />
      </Card>
    </div>
  )
}
