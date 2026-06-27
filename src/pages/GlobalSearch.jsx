import { useState, useCallback } from 'react'
import toast from 'react-hot-toast'
import { FiSearch, FiArrowDownCircle, FiArrowUpCircle, FiShoppingCart, FiUsers } from 'react-icons/fi'
import PageHeader from '../components/common/PageHeader'
import Card from '../components/common/Card'
import { Input } from '../components/common/Input'
import EmptyState from '../components/common/EmptyState'
import Spinner from '../components/common/Spinner'
import { useAuth } from '../context/AuthContext'
import { useAppData } from '../context/AppDataContext'
import { globalSearch } from '../services/supabase/appService'
import { formatCurrency, formatDate } from '../utils/format'
import './GlobalSearch.css'

const SOURCE_META = {
  income: { label: 'Income', icon: <FiArrowDownCircle />, pill: 'pill-success' },
  expense: { label: 'Expense', icon: <FiArrowUpCircle />, pill: 'pill-danger' },
  grocery_list: { label: 'Grocery List', icon: <FiShoppingCart />, pill: 'pill-info' },
  loan_given: { label: 'Money Lent', icon: <FiUsers />, pill: 'pill-info' },
  loan_taken: { label: 'Money Borrowed', icon: <FiUsers />, pill: 'pill-warning' },
}

export default function GlobalSearch() {
  const { user } = useAuth()
  const { profile } = useAppData()
  const currency = profile?.preferred_currency || 'PKR'

  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const [loading, setLoading] = useState(false)
  const [searched, setSearched] = useState(false)

  const runSearch = useCallback(async (q) => {
    if (!q.trim() || !user?.token) {
      setResults([])
      setSearched(false)
      return
    }
    setLoading(true)
    setSearched(true)
    try {
      const data = await globalSearch(user.token, q.trim())
      setResults(data)
    } catch (err) {
      toast.error(err.message || 'Search failed.')
    } finally {
      setLoading(false)
    }
  }, [user?.token])

  function handleChange(value) {
    setQuery(value)
    if (value.trim().length >= 2) {
      runSearch(value)
    } else {
      setResults([])
      setSearched(false)
    }
  }

  return (
    <div>
      <PageHeader title="Search" subtitle="Search across income, expenses, grocery lists, and loans." />

      <div className="global-search-bar">
        <Input
          icon={<FiSearch />}
          placeholder="Search by note, category, person, or list name…"
          value={query}
          onChange={(e) => handleChange(e.target.value)}
          autoFocus
        />
      </div>

      {loading ? (
        <Spinner fullPage size={32} />
      ) : !searched ? (
        <EmptyState icon={<FiSearch />} title="Start typing to search" message="Results from every module will show up here." />
      ) : results.length === 0 ? (
        <EmptyState icon={<FiSearch />} title="No results found" message={`Nothing matched "${query}".`} />
      ) : (
        <div className="global-search-results">
          {results.map((r, i) => {
            const meta = SOURCE_META[r.source] || {}
            return (
              <Card key={`${r.source}-${r.id}-${i}`} hoverable className="global-search-result">
                <span className="global-search-icon">{meta.icon}</span>
                <div className="global-search-info">
                  <div className="global-search-title-row">
                    <strong>{r.title}</strong>
                    <span className={`pill ${meta.pill || 'pill-neutral'}`}>{meta.label || r.source}</span>
                  </div>
                  {r.subtitle && <span className="text-tertiary">{r.subtitle}</span>}
                </div>
                <div className="global-search-meta">
                  {r.amount != null && <strong>{formatCurrency(r.amount, currency)}</strong>}
                  <span className="text-tertiary">{formatDate(r.record_date)}</span>
                </div>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
