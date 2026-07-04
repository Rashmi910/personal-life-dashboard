import { supabase } from '../lib/supabase'

/**
 * Cloud Data Service - Handles all Supabase CRUD operations
 * Abstraction layer between App and Supabase
 */

const isValidFreqArray = (v) =>
  Array.isArray(v) && v.every((d) => Number.isInteger(d) && d >= 0 && d <= 6)

const normalizeFreqFromDb = (freq, habitId) => {
  if (freq === 'daily' || freq === 'weekdays' || freq === 'weekends') return freq
  if (typeof freq === 'string' && freq.trim().startsWith('[')) {
    try {
      const parsed = JSON.parse(freq)
      if (isValidFreqArray(parsed)) return parsed
      console.warn('Habit freq array is invalid; falling back to daily.', { habitId })
      return 'daily'
    } catch (e) {
      console.warn('Habit freq JSON parsing failed; falling back to daily.', { habitId, error: e?.message })
      return 'daily'
    }
  }
  return 'daily'
}

const serializeFreq = (freq) => {
  if (freq === 'daily' || freq === 'weekdays' || freq === 'weekends') return freq
  if (isValidFreqArray(freq)) return JSON.stringify(freq)
  throw new Error('Invalid habit frequency value.')
}

export const cloudService = {
  // ============ HABITS ============
  async getHabits(userId) {
    const { data, error } = await supabase.from('habits').select('*').eq('user_id', userId)
    if (error) throw error
    return (data || []).map((h) => ({ ...h, freq: normalizeFreqFromDb(h.freq, h.id) }))
  },

  async createHabit(userId, { name, freq, color }) {
    const payloadFreq = serializeFreq(freq)
    const { data, error } = await supabase
      .from('habits')
      .insert([{ user_id: userId, name, freq: payloadFreq, color }])
      .select()
    if (error) throw error
    const created = data[0]
    return { ...created, freq }
  },

  async updateHabit(userId, id, { name, freq, color }) {
    const payloadFreq = serializeFreq(freq)
    const { data, error } = await supabase
      .from('habits')
      .update({ name, freq: payloadFreq, color })
      .eq('id', id)
      .eq('user_id', userId)
      .select()
    if (error) throw error
    const updated = data[0]
    return { ...updated, freq }
  },

  async deleteHabit(userId, id) {
    const { error } = await supabase.from('habits').delete().eq('id', id).eq('user_id', userId)
    if (error) throw error
  },

  // ============ COMPLETIONS ============
  async getCompletions(userId, startDate, endDate) {
    const { data, error } = await supabase
      .from('completions')
      .select('*')
      .eq('user_id', userId)
      .gte('completion_date', startDate)
      .lte('completion_date', endDate)
    if (error) throw error
    return data || []
  },

  async toggleCompletion(userId, habitId, date, completed) {
    const { error: deleteError } = await supabase
      .from('completions')
      .delete()
      .eq('user_id', userId)
      .eq('habit_id', habitId)
      .eq('completion_date', date)

    if (deleteError) throw deleteError

    if (!completed) {
      return // Deletion was the toggle-off action
    }

    const { data, error } = await supabase
      .from('completions')
      .insert([{ user_id: userId, habit_id: habitId, completion_date: date, completed: true }])
      .select()

    if (error) throw error
    return data[0]
  },

  // ============ EXPENSES ============
  async getExpenses(userId, startDate, endDate) {
    const { data, error } = await supabase
      .from('expenses')
      .select('*')
      .eq('user_id', userId)
      .gte('expense_date', startDate)
      .lte('expense_date', endDate)
      .order('expense_date', { ascending: false })
    if (error) throw error
    return data || []
  },

  async createExpense(userId, { amount, category, note, expense_date }) {
    const { data, error } = await supabase
      .from('expenses')
      .insert([{ user_id: userId, amount, category, note, expense_date }])
      .select()
    if (error) throw error
    return data[0]
  },

  async updateExpense(userId, id, { amount, category, note, expense_date }) {
    const { data, error } = await supabase
      .from('expenses')
      .update({ amount, category, note, expense_date })
      .eq('id', id)
      .eq('user_id', userId)
      .select()
    if (error) throw error
    return data[0]
  },

  async deleteExpense(userId, id) {
    const { error } = await supabase.from('expenses').delete().eq('id', id).eq('user_id', userId)
    if (error) throw error
  },

  // ============ INCOMES ============
  async getIncomes(userId, startDate, endDate) {
    const { data, error } = await supabase
      .from('incomes')
      .select('*')
      .eq('user_id', userId)
      .gte('income_date', startDate)
      .lte('income_date', endDate)
      .order('income_date', { ascending: false })
    if (error) throw error
    return data || []
  },

  async createIncome(userId, { amount, source, note, income_date }) {
    const { data, error } = await supabase
      .from('incomes')
      .insert([{ user_id: userId, amount, source, note, income_date }])
      .select()
    if (error) throw error
    return data[0]
  },

  async updateIncome(userId, id, { amount, source, note, income_date }) {
    const { data, error } = await supabase
      .from('incomes')
      .update({ amount, source, note, income_date })
      .eq('id', id)
      .eq('user_id', userId)
      .select()
    if (error) throw error
    return data[0]
  },

  async deleteIncome(userId, id) {
    const { error } = await supabase.from('incomes').delete().eq('id', id).eq('user_id', userId)
    if (error) throw error
  },

  // ============ TODOS ============
  async getTodos(userId, startDate, endDate) {
    const { data, error } = await supabase
      .from('todos')
      .select('*')
      .eq('user_id', userId)
      .gte('todo_date', startDate)
      .lte('todo_date', endDate)
      .order('todo_date', { ascending: false })
    if (error) throw error
    return data || []
  },

  async createTodo(userId, { text, done, todo_date, rolled_from }) {
    const { data, error } = await supabase
      .from('todos')
      .insert([{ user_id: userId, text, done, todo_date, rolled_from }])
      .select()
    if (error) throw error
    return data[0]
  },

  async updateTodo(userId, id, { text, done, todo_date, rolled_from }) {
    const { data, error } = await supabase
      .from('todos')
      .update({ text, done, todo_date, rolled_from })
      .eq('id', id)
      .eq('user_id', userId)
      .select()
    if (error) throw error
    return data[0]
  },

  async deleteTodo(userId, id) {
    const { error } = await supabase.from('todos').delete().eq('id', id).eq('user_id', userId)
    if (error) throw error
  },

  async toggleTodo(userId, id, done) {
    const { data, error } = await supabase
      .from('todos')
      .update({ done })
      .eq('id', id)
      .eq('user_id', userId)
      .select()
    if (error) throw error
    return data[0]
  },

  // ============ TASKS ============
  async getTasks(userId, startDate, endDate) {
    const { data, error } = await supabase
      .from('tasks')
      .select('*')
      .eq('user_id', userId)
      .gte('task_date', startDate)
      .lte('task_date', endDate)
      .order('task_date', { ascending: false })
    if (error) throw error
    return data || []
  },

  async createTask(userId, { text, task_date }) {
    const { data, error } = await supabase
      .from('tasks')
      .insert([{ user_id: userId, text, task_date, created_at: new Date().toISOString() }])
      .select()
    if (error) throw error
    return data[0]
  },

  async updateTask(userId, id, { text, task_date }) {
    const { data, error } = await supabase
      .from('tasks')
      .update({ text, task_date })
      .eq('id', id)
      .eq('user_id', userId)
      .select()
    if (error) throw error
    return data[0]
  },

  async deleteTask(userId, id) {
    const { error } = await supabase.from('tasks').delete().eq('id', id).eq('user_id', userId)
    if (error) throw error
  },
}


