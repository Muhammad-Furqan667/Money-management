import { useEffect, useState, useCallback } from 'react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import {
  FiArrowDownCircle, FiArrowUpCircle, FiDollarSign, FiClock,
  FiUsers, FiAlertTriangle, FiShoppingCart, FiPlus,
} from 'react-icons/fi'
import PageHeader from '../components/common/PageHeader'
import MonthSwitcher from '../components/common/MonthSwitcher'
import { StatCard } from '../components/common/Card'
import Card from '../components/common/Card'
import Button from '../components/common/Button'
import EmptyState from '../components/common/EmptyState'
import Spinner from '../components/common/Spinner'
import { useAuth } from '../context/AuthContext'
import { useAppData } from '../context/AppDataContext'
import {
  getDashboardSummary, getDashboardRecentExpenses,
  getDashboardUpcomingLoanDues, getDashboardRecentGroceryLists,
} from '../services/supabase/appService'
import { listBudgetsWithProgress } from '../services/supabase/budgetOvertimeService'
import { formatCurrency, formatDate, firstOfMonth } from '../utils/format'
import './Dashboard.css'

export default function Dashboard() {
  const { user } = useAuth()
  const { profile } = useAppData()
  const [month, setMonth] = useState(firstOfMonth())
  const [summary, setSummary] = useState(null)
  const [recentExpenses, setRecentExpenses] = useState([])
  const [upcomingDues, setUpcomingDues] = useState([])
  const [budgetWarnings, setBudgetWarnings] = useState([])
  const [recentGroceryLists, setRecentGroceryLists] = useState([])
  const [loading, setLoading] = useState(true)

  const currency = profile?.preferred_currency || 'PKR'

  const load = useCallback(async () => {
    if (!user?.token) return
    setLoading(true)

    // Load each section independently so one failure doesn't blank the entire dashboard
    const settle = (p) => p.catch((err) => { console.error('Dashboard section error:', err); return null })

    const [s, exp, dues, budgets, lists] = await Promise.all([
      settle(getDashboardSummary(user.token, month)),
      settle(getDashboardRecentExpenses(user.token, 5)),
      settle(getDashboardUpcomingLoanDues(user.token, 5)),
      settle(listBudgetsWithProgress(user.token, month)),
      settle(getDashboardRecentGroceryLists(user.token, 4)),
    ])

    setSummary(s ?? null)
    setRecentExpenses(exp ?? [])
    setUpcomingDues(dues ?? [])
    setBudgetWarnings((budgets ?? []).filter((b) => b.status !== 'ok'))
    setRecentGroceryLists(lists ?? [])
    setLoading(false)
  }, [user?.token, month])

  useEffect(() => { load() }, [load])

  if (loading && !summary) return <Spinner fullPage size={36} />

  return (
    <div>
      <PageHeader
        title={`Hey${user?.name ? ', ' + user.name.split(' ')[0] : ''} 👋`}
        subtitle="Here's where your money stands this month."
        action={<MonthSwitcher month={month} onChange={setMonth} />}
      />

      <div className="dashboard-stats-grid">
        <StatCard
          icon={<FiArrowDownCircle />}
          label="Total Income"
          value={formatCurrency(summary?.total_income, currency)}
          accent="success"
        />
        <StatCard
          icon={<FiArrowUpCircle />}
          label="Total Expenses"
          value={formatCurrency(summary?.total_expenses, currency)}
          accent="danger"
        />
        <StatCard
          icon={<FiDollarSign />}
          label="Remaining Balance"
          value={formatCurrency(summary?.remaining_balance, currency)}
          accent="brand"
        />
        <StatCard
          icon={<FiDollarSign />}
          label="Monthly Savings"
          value={formatCurrency(summary?.monthly_savings, currency)}
          accent="info"
        />
        <StatCard
          icon={<FiClock />}
          label="Overtime Hours"
          value={`${summary?.overtime_hours || 0} hrs`}
          accent="warning"
        />
        <StatCard
          icon={<FiClock />}
          label="Overtime Earnings"
          value={formatCurrency(summary?.overtime_earnings, currency)}
          accent="warning"
        />
        <StatCard
          icon={<FiUsers />}
          label="Money Lent (Outstanding)"
          value={formatCurrency(summary?.outstanding_lent, currency)}
          accent="info"
        />
        <StatCard
          icon={<FiUsers />}
          label="Money Borrowed (Outstanding)"
          value={formatCurrency(summary?.outstanding_borrowed, currency)}
          accent="danger"
        />
      </div>

      <div className="dashboard-bottom-grid">
        <Card>
          <div className="dashboard-card-header">
            <h3>Recent Expenses</h3>
            <Link to="/expenses"><Button variant="ghost" size="sm">View all</Button></Link>
          </div>
          {recentExpenses.length === 0 ? (
            <EmptyState
              icon={<FiArrowUpCircle />}
              title="No expenses yet"
              message="Log your first expense to start tracking where your money goes."
              action={<Link to="/expenses"><Button size="sm" icon={<FiPlus />}>Add Expense</Button></Link>}
            />
          ) : (
            <ul className="dashboard-list">
              {recentExpenses.map((e) => (
                <li key={e.id}>
                  <div>
                    <strong>{e.category}</strong>
                    <span className="text-tertiary">{e.note ? ` · ${e.note}` : ''}</span>
                  </div>
                  <div className="dashboard-list-right">
                    <span className="text-tertiary">{formatDate(e.expense_date)}</span>
                    <span className="dashboard-amount-negative">-{formatCurrency(e.amount, currency)}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <div className="dashboard-card-header">
            <h3>Upcoming Loan Due Dates</h3>
            <Link to="/loans"><Button variant="ghost" size="sm">View all</Button></Link>
          </div>
          {upcomingDues.length === 0 ? (
            <EmptyState icon={<FiUsers />} title="Nothing due" message="No upcoming loan or borrowing due dates." />
          ) : (
            <ul className="dashboard-list">
              {upcomingDues.map((d, i) => (
                <li key={i}>
                  <div>
                    <strong>{d.person_name}</strong>
                    <span className={`pill ${d.kind === 'lent' ? 'pill-info' : 'pill-warning'}`} style={{ marginLeft: 8 }}>
                      {d.kind === 'lent' ? 'Lent' : 'Borrowed'}
                    </span>
                  </div>
                  <div className="dashboard-list-right">
                    <span className="text-tertiary">Due {formatDate(d.due_date)}</span>
                    <span>{formatCurrency(d.amount, currency)}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <div className="dashboard-card-header">
            <h3>Budget Warnings</h3>
            <Link to="/budgets"><Button variant="ghost" size="sm">View all</Button></Link>
          </div>
          {budgetWarnings.length === 0 ? (
            <EmptyState icon={<FiAlertTriangle />} title="All on track" message="No budgets are close to their limit this month." />
          ) : (
            <ul className="dashboard-list">
              {budgetWarnings.map((b) => (
                <li key={b.id}>
                  <div>
                    <strong>{b.category}</strong>
                    <span className={`pill ${b.status === 'exceeded' ? 'pill-danger' : 'pill-warning'}`} style={{ marginLeft: 8 }}>
                      {b.status === 'exceeded' ? 'Exceeded' : 'Near Limit'}
                    </span>
                  </div>
                  <div className="dashboard-list-right">
                    <span>{formatCurrency(b.spent, currency)} / {formatCurrency(b.limit_amount, currency)}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <div className="dashboard-card-header">
            <h3>Recent Grocery Lists</h3>
            <Link to="/grocery"><Button variant="ghost" size="sm">View all</Button></Link>
          </div>
          {recentGroceryLists.length === 0 ? (
            <EmptyState
              icon={<FiShoppingCart />}
              title="No grocery lists yet"
              message="Create a list for your next shopping trip."
              action={<Link to="/grocery"><Button size="sm" icon={<FiPlus />}>New List</Button></Link>}
            />
          ) : (
            <ul className="dashboard-list">
              {recentGroceryLists.map((l) => (
                <li key={l.id}>
                  <div><strong>{l.title}</strong></div>
                  <span className={`pill ${l.status === 'completed' ? 'pill-success' : 'pill-neutral'}`}>
                    {l.status === 'completed' ? 'Completed' : 'Active'}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  )
}
