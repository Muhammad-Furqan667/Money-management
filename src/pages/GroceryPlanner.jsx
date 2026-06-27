import { useState, useEffect, useCallback } from 'react'
import toast from 'react-hot-toast'
import { FiPlus, FiShoppingCart, FiSearch } from 'react-icons/fi'
import PageHeader from '../components/common/PageHeader'
import Button from '../components/common/Button'
import EmptyState from '../components/common/EmptyState'
import ConfirmDialog from '../components/common/ConfirmDialog'
import { Input } from '../components/common/Input'
import Spinner from '../components/common/Spinner'
import GroceryListCard from '../components/grocery/GroceryListCard'
import GroceryListForm from '../components/forms/GroceryListForm'
import GroceryListDetail from '../components/grocery/GroceryListDetail'
import { useAuth } from '../context/AuthContext'
import { useAppData } from '../context/AppDataContext'
import { listGroceryLists, createGroceryList, duplicateGroceryList, deleteGroceryList } from '../services/supabase/groceryService'
import './GroceryPlanner.css'

export default function GroceryPlanner() {
  const { user } = useAuth()
  const { profile } = useAppData()
  const currency = profile?.preferred_currency || 'PKR'

  const [tab, setTab] = useState('active') // active | completed | templates
  const [search, setSearch] = useState('')
  const [lists, setLists] = useState([])
  const [loading, setLoading] = useState(true)
  const [formOpen, setFormOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(null)
  const [activeDetail, setActiveDetail] = useState(null)

  const load = useCallback(async () => {
    if (!user?.token) return
    setLoading(true)
    try {
      const data = await listGroceryLists(user.token, {
        search: search || undefined, templatesOnly: tab === 'templates',
      })
      setLists(data)
    } catch (err) {
      toast.error(err.message || 'Failed to load grocery lists.')
    } finally {
      setLoading(false)
    }
  }, [user?.token, search, tab])

  useEffect(() => { load() }, [load])

  const filtered = lists.filter((l) => {
    if (tab === 'templates') return l.is_template
    if (tab === 'completed') return l.status === 'completed' && !l.is_template
    return l.status === 'active' && !l.is_template
  })

  async function handleCreate(data) {
    setSaving(true)
    try {
      await createGroceryList(user.token, data)
      toast.success('List created.')
      setFormOpen(false)
      load()
    } catch (err) {
      toast.error(err.message || 'Failed to create list.')
    } finally {
      setSaving(false)
    }
  }

  async function handleDuplicate(list) {
    try {
      await duplicateGroceryList(user.token, list.id)
      toast.success('List duplicated.')
      load()
    } catch (err) {
      toast.error(err.message || 'Failed to duplicate list.')
    }
  }

  async function handleDelete() {
    try {
      await deleteGroceryList(user.token, confirmDelete.id)
      toast.success('List deleted.')
      setConfirmDelete(null)
      load()
    } catch (err) {
      toast.error(err.message || 'Failed to delete list.')
    }
  }

  async function handleUseTemplate(template) {
    try {
      const newList = await duplicateGroceryList(user.token, template.id, `${template.title} (${new Date().toLocaleDateString()})`)
      toast.success('New list created from template.')
      load()
      setActiveDetail(newList)
    } catch (err) {
      toast.error(err.message || 'Failed to use template.')
    }
  }

  return (
    <div>
      <PageHeader
        title="Grocery Planner"
        subtitle="Plan your shopping, track prices, and reuse templates for recurring trips."
        action={<Button icon={<FiPlus />} onClick={() => setFormOpen(true)}>New List</Button>}
      />

      <div className="grocery-tabs">
        <button className={tab === 'active' ? 'grocery-tab-active' : ''} onClick={() => setTab('active')}>Active Lists</button>
        <button className={tab === 'completed' ? 'grocery-tab-active' : ''} onClick={() => setTab('completed')}>Completed</button>
        <button className={tab === 'templates' ? 'grocery-tab-active' : ''} onClick={() => setTab('templates')}>Templates</button>
      </div>

      <div className="grocery-search">
        <Input icon={<FiSearch />} placeholder="Search lists…" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      {loading ? (
        <Spinner fullPage size={32} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<FiShoppingCart />}
          title={tab === 'templates' ? 'No templates yet' : 'No lists here yet'}
          message={tab === 'templates'
            ? 'Save a list as a template to quickly reuse it for recurring grocery runs.'
            : 'Create a list for your next shopping trip.'}
          action={<Button icon={<FiPlus />} onClick={() => setFormOpen(true)}>New List</Button>}
        />
      ) : (
        <div className="grocery-grid">
          {filtered.map((list) => (
            <GroceryListCard
              key={list.id}
              list={list}
              currency={currency}
              onOpen={tab === 'templates' ? handleUseTemplate : setActiveDetail}
              onDuplicate={handleDuplicate}
              onDelete={setConfirmDelete}
            />
          ))}
        </div>
      )}

      <GroceryListForm open={formOpen} onClose={() => setFormOpen(false)} onSubmit={handleCreate} saving={saving} />

      <GroceryListDetail
        open={!!activeDetail}
        list={activeDetail}
        token={user?.token}
        currency={currency}
        onClose={() => setActiveDetail(null)}
        onChanged={load}
      />

      <ConfirmDialog
        open={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        onConfirm={handleDelete}
        title="Delete this list?"
        message={`This will permanently delete "${confirmDelete?.title}" and all its items.`}
        confirmLabel="Delete"
        danger
      />
    </div>
  )
}
