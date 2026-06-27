import { useState, useEffect } from 'react'
import { FormField, Input } from '../common/Input'
import Button from '../common/Button'
import Modal from '../common/Modal'

const PRESET_TEMPLATES = ['Monthly Grocery', 'Weekly Grocery', 'Ramadan Grocery', 'Eid Shopping']

export default function GroceryListForm({ open, onClose, onSubmit, saving }) {
  const [title, setTitle] = useState('')
  const [isTemplate, setIsTemplate] = useState(false)
  const [templateName, setTemplateName] = useState('')
  const [errors, setErrors] = useState({})

  useEffect(() => {
    if (open) {
      setTitle('')
      setIsTemplate(false)
      setTemplateName('')
      setErrors({})
    }
  }, [open])

  function validate() {
    const e = {}
    if (!title.trim()) e.title = 'Give your list a name.'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  function handleSubmit(ev) {
    ev.preventDefault()
    if (!validate()) return
    onSubmit({ title: title.trim(), isTemplate, templateName: isTemplate ? (templateName || title.trim()) : null })
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="New Grocery List"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button onClick={handleSubmit} loading={saving}>Create List</Button>
        </>
      }
    >
      <form onSubmit={handleSubmit}>
        <FormField label="List Name" error={errors.title} required>
          <Input placeholder="e.g. This Week's Grocery" value={title} onChange={(e) => setTitle(e.target.value)} />
        </FormField>
        <FormField label="Save as a reusable template?" hint="Templates can be reused for recurring shopping like monthly or Ramadan groceries.">
          <label className="flex items-center gap-2" style={{ fontSize: 'var(--font-size-sm)' }}>
            <input type="checkbox" checked={isTemplate} onChange={(e) => setIsTemplate(e.target.checked)} />
            Mark as template
          </label>
        </FormField>
        {isTemplate && (
          <FormField label="Template Name" hint="Pick a preset or type your own">
            <Input
              placeholder="e.g. Monthly Grocery"
              value={templateName}
              onChange={(e) => setTemplateName(e.target.value)}
              list="template-presets"
            />
            <datalist id="template-presets">
              {PRESET_TEMPLATES.map((t) => <option key={t} value={t} />)}
            </datalist>
          </FormField>
        )}
      </form>
    </Modal>
  )
}
