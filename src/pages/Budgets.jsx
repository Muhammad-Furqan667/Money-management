import { useState, useEffect, useCallback } from 'react'
import toast from 'react-hot-toast'
import { FiPlus, FiTrash2, FiPieChart } from 'react-icons/fi'
import PageHeader from '../components/common/PageHeader'
import Button from '../components/common/Button'
import Card from '../components/common/Card'
import EmptyState from '../components/common/EmptyState'
import ConfirmDialog from '../components/common/ConfirmDialog'
import MonthSwitcher from '../components/common/MonthSwitcher'
import BudgetProgressBar from '../components/common/BudgetProgressBar'
import BudgetForm from '../components/forms/BudgetForm'
import Spinner from '../components/common/Spinner'
import { useAuth } from '../context/AuthContext'
import { useAppData } from '../context/AppDataContext'
import { listBudgetsWithProgress, upsertBudget, deleteBudget } from '../services/supabase/budgetOvertimeService'
import { formatCurrency, firstOfMonth } from '../utils/format'
import './Budgets.css'

export default function Budgets() {
  const { user } = useAuth()
  const { profile } = useAppData()
  const currency = profile?.preferred_currency || 'PKR'

  const [month, setMonth] = useState(firstOfMonth())
  const [budgets, setBudgets] = useState([])
  const [loading, setLoading] = useState(true)
  const [formOpen, setFormOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const load = useCallback(async () => {
    if (!user?.token) return
    setLoading(true)
    try {
      const data = await listBudgetsWithProgress(user.token, month)
      setBudgets(data)
    } catch (err) {
      toast.error(err.message || 'Failed to load budgets.')
    } finally {
      setLoading(false)
    }
  }, [user?.token, month])

  useEffect(() => { load() }, [load])

  async function handleSave({ category, limit }) {
    setSaving(true)
    try {
      await upsertBudget(user.token, { category, month, limit })
      toast.success('Budget saved.')
      setFormOpen(false)
      load()
    } catch (err) {
      toast.error(err.message || 'Failed to save budget.')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete() {
    setDeleting(true)
    try {
      await deleteBudget(user.token, confirmDelete.id)
      toast.success('Budget removed.')
      setConfirmDelete(null)
      load()
    } catch (err) {
      toast.error(err.message || 'Failed to remove budget.')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div>
      <PageHeader
        title="Budgets"
        subtitle="Set monthly spending limits by category and track your progress."
        action={(
          <>
            <MonthSwitcher month={month} onChange={setMonth} />
            <Button icon={<FiPlus />} onClick={() => setFormOpen(true)}>Set Budget</Button>
          </>
        )}
      />

      {loading ? (
        <Spinner fullPage size={32} />
      ) : budgets.length === 0 ? (
        <Card>
          <EmptyState
            icon={<FiPieChart />}
            title="No budgets set for this month"
            message="Set a spending limit for a category like Food or Petrol to start tracking progress."
            action={<Button icon={<FiPlus />} onClick={() => setFormOpen(true)}>Set Budget</Button>}
          />
        </Card>
      ) : (
        <div className="budgets-grid">
          {budgets.map((b) => (
            <Card key={b.id} className="budget-card">
              <div className="budget-card-top">
                <h4>{b.category}</h4>
                <button className="budget-card-delete" onClick={() => setConfirmDelete(b)} aria-label="Delete budget">
                  <FiTrash2 />
                </button>
              </div>
              <BudgetProgressBar percent={b.percent_used} status={b.status} />
              <div className="budget-card-figures">
                <span>{formatCurrency(b.spent, currency)} spent</span>
                <span className="text-tertiary">of {formatCurrency(b.limit_amount, currency)}</span>
              </div>
              {b.status === 'exceeded' && <span className="pill pill-danger">Budget Exceeded</span>}
              {b.status === 'warning' && <span className="pill pill-warning">Near Limit ({b.percent_used}%)</span>}
              {b.status === 'ok' && <span className="pill pill-success">On Track</span>}
            </Card>
          ))}
        </div>
      )}

      <BudgetForm
        open={formOpen}
        onClose={() => setFormOpen(false)}
        onSubmit={handleSave}
        saving={saving}
        existingCategories={budgets.map((b) => b.category)}
      />

      <ConfirmDialog
        open={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        onConfirm={handleDelete}
        title="Remove this budget?"
        message={`This will remove the budget for ${confirmDelete?.category}. Your expenses will not be affected.`}
        confirmLabel="Remove"
        danger
        loading={deleting}
      />
    </div>
  )
}
