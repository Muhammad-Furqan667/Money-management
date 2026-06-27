import { supabase } from './client'

export const GROCERY_UNITS = [
  'kg', 'gram', 'litre', 'ml', 'pieces', 'packet', 'bottle', 'box', 'dozen', 'custom',
]

export async function createGroceryList(token, { title, isTemplate, templateName }) {
  const { data, error } = await supabase.rpc('create_grocery_list', {
    p_token: token, p_title: title, p_is_template: !!isTemplate, p_template_name: templateName || null,
  })
  if (error) throw error
  return data
}

export async function duplicateGroceryList(token, listId, newTitle) {
  const { data, error } = await supabase.rpc('duplicate_grocery_list', {
    p_token: token, p_list_id: listId, p_new_title: newTitle || null,
  })
  if (error) throw error
  return data
}

export async function deleteGroceryList(token, id) {
  const { error } = await supabase.rpc('delete_grocery_list', { p_token: token, p_id: id })
  if (error) throw error
}

export async function listGroceryLists(token, { search, templatesOnly = false } = {}) {
  const { data, error } = await supabase.rpc('list_grocery_lists', {
    p_token: token, p_search: search || null, p_templates_only: templatesOnly,
  })
  if (error) throw error
  return data || []
}

export async function getGroceryListItems(token, listId) {
  const { data, error } = await supabase.rpc('get_grocery_list_items', {
    p_token: token, p_list_id: listId,
  })
  if (error) throw error
  return data || []
}

export async function addGroceryItem(token, listId, { name, qty, unit, estimated, notes }) {
  const { data, error } = await supabase.rpc('add_grocery_item', {
    p_token: token, p_list_id: listId, p_name: name, p_qty: qty, p_unit: unit,
    p_estimated: estimated, p_notes: notes || null,
  })
  if (error) throw error
  return data
}

export async function updateGroceryItem(token, itemId, { name, qty, unit, estimated, actual, purchased, notes }) {
  const { data, error } = await supabase.rpc('update_grocery_item', {
    p_token: token, p_item_id: itemId, p_name: name ?? null, p_qty: qty ?? null,
    p_unit: unit ?? null, p_estimated: estimated ?? null, p_actual: actual ?? null,
    p_purchased: purchased ?? null, p_notes: notes ?? null,
  })
  if (error) throw error
  return data
}

export async function deleteGroceryItem(token, itemId) {
  const { error } = await supabase.rpc('delete_grocery_item', { p_token: token, p_item_id: itemId })
  if (error) throw error
}

export async function completeGroceryList(token, listId, convertToExpense) {
  const { data, error } = await supabase.rpc('complete_grocery_list', {
    p_token: token, p_list_id: listId, p_convert_to_expense: !!convertToExpense,
  })
  if (error) throw error
  return data
}
