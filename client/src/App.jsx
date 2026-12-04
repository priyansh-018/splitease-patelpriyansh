import React, { useState, useEffect, useMemo, useCallback } from 'react'
import {
  Wallet,
  Users,
  PlusCircle,
  Trash2,
  Receipt,
  ArrowRight,
  ArrowLeft,
  ArrowUpRight,
  ArrowDownRight,
  CheckCircle2,
  DollarSign,
  HandCoins,
  Pencil,
  Check,
  X,
  AlertCircle,
  Loader2,
  Calendar,
  LogOut,
  LogIn,
  UserPlus,
  FolderOpen,
  Lock,
  Mail,
  User as UserIcon
} from 'lucide-react'

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api'
const TOKEN_KEY = 'spliteasy_token'

export default function App() {
  // --- Auth State ---
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY) || '')
  const [user, setUser] = useState(null)
  const [authChecking, setAuthChecking] = useState(!!localStorage.getItem(TOKEN_KEY))
  const [authMode, setAuthMode] = useState('login') // 'login' | 'register'
  const [authName, setAuthName] = useState('')
  const [authEmail, setAuthEmail] = useState('')
  const [authPassword, setAuthPassword] = useState('')
  const [authSubmitting, setAuthSubmitting] = useState(false)

  // --- App Data State ---
  const [groups, setGroups] = useState([])
  const [selectedGroup, setSelectedGroup] = useState(null)
  const [expenses, setExpenses] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  // --- Create Group Form State ---
  const [groupNameInput, setGroupNameInput] = useState('')
  const [memberDraft, setMemberDraft] = useState('')
  const [draftMembers, setDraftMembers] = useState([])

  // --- Group Rename / Add Member (Stretch Goal) ---
  const [renamingGroup, setRenamingGroup] = useState(false)
  const [renameValue, setRenameValue] = useState('')
  const [addMemberInput, setAddMemberInput] = useState('')

  // --- Expense Form State ---
  const [description, setDescription] = useState('')
  const [amount, setAmount] = useState('')
  const [paidBy, setPaidBy] = useState('')

  // --- Edit Expense State ---
  const [editingExpenseId, setEditingExpenseId] = useState(null)
  const [editDesc, setEditDesc] = useState('')
  const [editAmount, setEditAmount] = useState('')
  const [editPaidBy, setEditPaidBy] = useState('')

  // --- Logout Helper ---
  const logout = useCallback((message = '') => {
    localStorage.removeItem(TOKEN_KEY)
    setToken('')
    setUser(null)
    setGroups([])
    setSelectedGroup(null)
    setExpenses([])
    setError(message)
  }, [])

  // --- Authenticated API Helper ---
  const apiFetch = useCallback(
    async (path, options = {}) => {
      const headers = {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options.headers || {}),
      }

      const res = await fetch(`${API_BASE}${path}`, {
        ...options,
        headers,
      })

      // Auto-logout on 401 for protected routes
      if (res.status === 401 && !path.startsWith('/auth/login') && !path.startsWith('/auth/register')) {
        logout('Your session expired. Please log in again.')
        throw new Error('Session expired. Please log in again.')
      }

      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(data.error || 'Request failed')
      }
      return data
    },
    [token, logout]
  )

  // --- Verify saved token on startup ---
  useEffect(() => {
    if (!token) return

    let cancelled = false
    apiFetch('/auth/me')
      .then((me) => {
        if (!cancelled) setUser(me)
      })
      .catch((err) => {
        if (!cancelled && err.message !== 'Session expired. Please log in again.') {
          setError('Cannot reach the server. Please check if the backend is running.')
        }
      })
      .finally(() => {
        if (!cancelled) setAuthChecking(false)
      })

    return () => {
      cancelled = true
    }
  }, [token, apiFetch])

  // --- Load User's Groups once logged in ---
  useEffect(() => {
    if (!user) return

    let cancelled = false
    apiFetch('/groups')
      .then((data) => {
        if (!cancelled) setGroups(data)
      })
      .catch((err) => {
        if (!cancelled) setError(err.message)
      })

    return () => {
      cancelled = true
    }
  }, [user, apiFetch])

  // --- Load Expenses when a Group is opened ---
  const openGroup = async (group) => {
    setSelectedGroup(group)
    setPaidBy(group.members[0] || '')
    setRenamingGroup(false)
    setAddMemberInput('')
    setEditingExpenseId(null)
    setLoading(true)
    setError('')

    try {
      const data = await apiFetch(`/groups/${group._id}/expenses`)
      setExpenses(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  // --- Auth Submit Handler ---
  const handleAuthSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setAuthSubmitting(true)

    try {
      const endpoint = authMode === 'register' ? '/auth/register' : '/auth/login'
      const body =
        authMode === 'register'
          ? { name: authName, email: authEmail, password: authPassword }
          : { email: authEmail, password: authPassword }

      const data = await apiFetch(endpoint, {
        method: 'POST',
        body: JSON.stringify(body),
      })

      localStorage.setItem(TOKEN_KEY, data.token)
      setToken(data.token)
      setUser(data.user)
      setAuthName('')
      setAuthEmail('')
      setAuthPassword('')
    } catch (err) {
      setError(err.message)
    } finally {
      setAuthSubmitting(false)
    }
  }

  // --- Group Creation Handlers ---
  const handleAddDraftMember = (e) => {
    e.preventDefault()
    setError('')
    const trimmed = memberDraft.trim()
    if (!trimmed) return
    if (draftMembers.length >= 6) {
      setError('Maximum 6 members allowed per group.')
      return
    }
    if (draftMembers.some((m) => m.toLowerCase() === trimmed.toLowerCase())) {
      setError(`"${trimmed}" is already added.`)
      return
    }
    setDraftMembers([...draftMembers, trimmed])
    setMemberDraft('')
  }

  const handleCreateGroup = async (e) => {
    e.preventDefault()
    setError('')

    if (!groupNameInput.trim()) {
      setError('Please enter a group name.')
      return
    }
    if (draftMembers.length < 2 || draftMembers.length > 6) {
      setError('Please add between 2 and 6 members to create a group.')
      return
    }

    try {
      const newGroup = await apiFetch('/groups', {
        method: 'POST',
        body: JSON.stringify({
          name: groupNameInput.trim(),
          members: draftMembers,
        }),
      })

      setGroups((prev) => [newGroup, ...prev])
      setGroupNameInput('')
      setDraftMembers([])
      setMemberDraft('')
    } catch (err) {
      setError(err.message)
    }
  }

  const handleDeleteGroup = async (group) => {
    if (!window.confirm(`Delete "${group.name}" and all its expenses?`)) return
    setError('')

    try {
      await apiFetch(`/groups/${group._id}`, { method: 'DELETE' })
      setGroups((prev) => prev.filter((g) => g._id !== group._id))
      if (selectedGroup?._id === group._id) {
        setSelectedGroup(null)
        setExpenses([])
      }
    } catch (err) {
      setError(err.message)
    }
  }

  // --- Stretch Goal: Rename Group & Add Member to Existing Group ---
  const handleRenameGroup = async (e) => {
    e.preventDefault()
    if (!renameValue.trim()) {
      setError('Group name cannot be empty.')
      return
    }
    setError('')
    try {
      const updated = await apiFetch(`/groups/${selectedGroup._id}`, {
        method: 'PUT',
        body: JSON.stringify({ name: renameValue.trim() }),
      })
      setSelectedGroup(updated)
      setGroups((prev) => prev.map((g) => (g._id === updated._id ? updated : g)))
      setRenamingGroup(false)
    } catch (err) {
      setError(err.message)
    }
  }

  const handleAddMemberToGroup = async (e) => {
    e.preventDefault()
    const trimmed = addMemberInput.trim()
    if (!trimmed) return
    setError('')

    try {
      const updated = await apiFetch(`/groups/${selectedGroup._id}`, {
        method: 'PUT',
        body: JSON.stringify({ newMember: trimmed }),
      })
      setSelectedGroup(updated)
      setGroups((prev) => prev.map((g) => (g._id === updated._id ? updated : g)))
      setAddMemberInput('')
    } catch (err) {
      setError(err.message)
    }
  }

  // --- Expense Handlers (inside selectedGroup) ---
  const handleAddExpense = async (e) => {
    e.preventDefault()
    setError('')

    if (!description.trim()) {
      setError('Please enter an expense description.')
      return
    }
    const numAmount = parseFloat(amount)
    if (!numAmount || numAmount <= 0) {
      setError('Please enter a valid amount greater than 0.')
      return
    }

    try {
      const created = await apiFetch(`/groups/${selectedGroup._id}/expenses`, {
        method: 'POST',
        body: JSON.stringify({
          description: description.trim(),
          amount: numAmount,
          paidBy: activePaidBy,
        }),
      })
      setExpenses((prev) => [created, ...prev])
      setDescription('')
      setAmount('')
    } catch (err) {
      setError(err.message)
    }
  }

  const handleUpdateExpense = async (expenseId) => {
    setError('')
    const numAmount = parseFloat(editAmount)
    if (!editDesc.trim()) {
      setError('Description cannot be empty.')
      return
    }
    if (!numAmount || numAmount <= 0) {
      setError('Amount must be greater than 0.')
      return
    }

    try {
      const updated = await apiFetch(`/groups/${selectedGroup._id}/expenses/${expenseId}`, {
        method: 'PUT',
        body: JSON.stringify({
          description: editDesc.trim(),
          amount: numAmount,
          paidBy: editPaidBy,
        }),
      })
      setExpenses((prev) => prev.map((item) => (item._id === expenseId ? updated : item)))
      setEditingExpenseId(null)
    } catch (err) {
      setError(err.message)
    }
  }

  const handleDeleteExpense = async (expenseId) => {
    setError('')
    try {
      await apiFetch(`/groups/${selectedGroup._id}/expenses/${expenseId}`, {
        method: 'DELETE',
      })
      setExpenses((prev) => prev.filter((item) => item._id !== expenseId))
    } catch (err) {
      setError(err.message)
    }
  }

  // --- Calculations inside Selected Group ---
  const groupMembers = useMemo(() => selectedGroup?.members || [], [selectedGroup])
  const activePaidBy = groupMembers.includes(paidBy) ? paidBy : groupMembers[0] || ''

  const totalSpent = useMemo(() => {
    return expenses.reduce((sum, item) => sum + Number(item.amount || 0), 0)
  }, [expenses])

  const equalShare = groupMembers.length > 0 ? totalSpent / groupMembers.length : 0

  const balances = useMemo(() => {
    return groupMembers.map((member) => {
      const paid = expenses
        .filter((e) => e.paidBy === member)
        .reduce((sum, e) => sum + Number(e.amount || 0), 0)
      const net = paid - equalShare
      return {
        name: member,
        paid,
        net,
        diff: Math.abs(net),
        status: net > 0.01 ? 'owed' : net < -0.01 ? 'owes' : 'settled',
      }
    })
  }, [groupMembers, expenses, equalShare])

  const settlements = useMemo(() => {
    const debtors = balances.filter((b) => b.net < -0.01).map((b) => ({ name: b.name, amount: Math.abs(b.net) }))
    const creditors = balances.filter((b) => b.net > 0.01).map((b) => ({ name: b.name, amount: b.net }))

    const result = []
    let d = 0
    let c = 0

    while (d < debtors.length && c < creditors.length) {
      const debtor = debtors[d]
      const creditor = creditors[c]
      const payment = Math.min(debtor.amount, creditor.amount)

      if (payment > 0.01) {
        result.push({ from: debtor.name, to: creditor.name, amount: payment })
      }

      debtor.amount -= payment
      creditor.amount -= payment
      if (debtor.amount < 0.01) d++
      if (creditor.amount < 0.01) c++
    }
    return result
  }, [balances])

  // --- Loading Auth Check Screen ---
  if (authChecking) {
    return (
      <div className="min-h-screen bg-[#FAF8F5] text-stone-900 flex items-center justify-center">
        <div className="flex items-center space-x-2 text-sm text-stone-600">
          <Loader2 className="w-5 h-5 animate-spin text-stone-800" />
          <span>Checking your session...</span>
        </div>
      </div>
    )
  }

  // --- Auth Screens (Login / Register) ---
  if (!user) {
    return (
      <div className="min-h-screen bg-[#FAF8F5] text-stone-900 flex flex-col justify-center items-center px-4 py-10">
        <div className="w-full max-w-md">
          {/* Logo Header */}
          <div className="flex items-center justify-center space-x-2.5 mb-6">
            <div className="w-10 h-10 rounded-xl bg-stone-900 text-white flex items-center justify-center shadow-xs">
              <Wallet className="w-5 h-5" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-stone-900">SplitEasy</h1>
          </div>

          {/* Auth Card */}
          <div className="p-6 rounded-2xl border border-stone-200 bg-white shadow-2xs">
            {/* Mode Tabs */}
            <div className="grid grid-cols-2 gap-1 p-1 bg-stone-100 rounded-xl mb-5 text-xs font-semibold">
              <button
                type="button"
                onClick={() => {
                  setAuthMode('login')
                  setError('')
                }}
                className={`py-2 rounded-lg transition-all flex items-center justify-center space-x-1.5 ${
                  authMode === 'login' ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-500 hover:text-stone-800'
                }`}
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Log In</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode('register')
                  setError('')
                }}
                className={`py-2 rounded-lg transition-all flex items-center justify-center space-x-1.5 ${
                  authMode === 'register' ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-500 hover:text-stone-800'
                }`}
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Create Account</span>
              </button>
            </div>

            {error && (
              <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center space-x-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleAuthSubmit} className="space-y-4">
              {authMode === 'register' && (
                <div>
                  <label className="block text-xs font-medium text-stone-600 mb-1">Full Name</label>
                  <div className="relative">
                    <UserIcon className="w-4 h-4 text-stone-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      placeholder="e.g. Aman Sharma"
                      value={authName}
                      onChange={(e) => setAuthName(e.target.value)}
                      className="w-full text-sm pl-9 pr-3 py-2 rounded-xl border border-stone-200 bg-stone-50 focus:outline-hidden focus:ring-2 focus:ring-stone-400"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-stone-600 mb-1">Email Address</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-stone-400 absolute left-3 top-2.5" />
                  <input
                    type="email"
                    placeholder="you@example.com"
                    value={authEmail}
                    onChange={(e) => setAuthEmail(e.target.value)}
                    className="w-full text-sm pl-9 pr-3 py-2 rounded-xl border border-stone-200 bg-stone-50 focus:outline-hidden focus:ring-2 focus:ring-stone-400"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-600 mb-1">Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-stone-400 absolute left-3 top-2.5" />
                  <input
                    type="password"
                    placeholder={authMode === 'register' ? 'At least 6 characters' : 'Enter your password'}
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    className="w-full text-sm pl-9 pr-3 py-2 rounded-xl border border-stone-200 bg-stone-50 focus:outline-hidden focus:ring-2 focus:ring-stone-400"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={authSubmitting}
                className="w-full py-2.5 px-4 rounded-xl text-sm font-medium bg-stone-900 hover:bg-stone-800 text-white transition-colors flex items-center justify-center space-x-2 disabled:opacity-50"
              >
                {authSubmitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : authMode === 'register' ? (
                  <UserPlus className="w-4 h-4" />
                ) : (
                  <LogIn className="w-4 h-4" />
                )}
                <span>{authMode === 'register' ? 'Create Account' : 'Log In'}</span>
              </button>
            </form>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-stone-900 font-sans pb-14">
      {/* Top Navbar */}
      <header className="border-b border-stone-200 bg-[#FAF8F5]/90 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-5xl mx-auto px-4 py-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center space-x-2.5">
            <button
              type="button"
              onClick={() => {
                setSelectedGroup(null)
                setExpenses([])
                setError('')
              }}
              className="flex items-center space-x-2.5 hover:opacity-85 transition-opacity"
            >
              <div className="w-9 h-9 rounded-xl bg-stone-900 text-white flex items-center justify-center shadow-xs">
                <Wallet className="w-4 h-4" />
              </div>
              <h1 className="text-xl font-bold tracking-tight text-stone-900">SplitEasy</h1>
            </button>
          </div>

          <div className="flex items-center space-x-3">
            <span className="text-xs font-medium text-stone-600 hidden sm:inline">
              Signed in as <strong className="text-stone-900">{user.name}</strong>
            </span>
            <button
              onClick={() => logout('')}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-stone-700 bg-stone-100 hover:bg-stone-200 transition-colors border border-stone-200"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-6">
        {/* Error Alert */}
        {error && (
          <div className="mb-6 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
            <button onClick={() => setError('')} className="font-bold text-xs ml-2 text-rose-500 hover:text-rose-700">
              Dismiss
            </button>
          </div>
        )}

        {/* Loading Spinner */}
        {loading && (
          <div className="mb-4 p-3 text-center text-xs text-stone-500 flex items-center justify-center space-x-2">
            <Loader2 className="w-4 h-4 animate-spin text-stone-700" />
            <span>Loading...</span>
          </div>
        )}

        {/* VIEW 1: GROUPS LIST & CREATE GROUP */}
        {!selectedGroup ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left: Create New Group */}
            <div className="lg:col-span-5">
              <div className="p-5 rounded-2xl border border-stone-200 bg-white shadow-2xs">
                <div className="flex items-center space-x-2 mb-4">
                  <PlusCircle className="w-4 h-4 text-stone-800" />
                  <h2 className="font-semibold text-stone-900 text-sm">Create a New Group</h2>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-stone-600 mb-1">Group Name</label>
                    <input
                      type="text"
                      placeholder="e.g. Goa Trip, Flat 4B, Hostel Room"
                      value={groupNameInput}
                      onChange={(e) => setGroupNameInput(e.target.value)}
                      className="w-full text-sm px-3 py-2 rounded-xl border border-stone-200 bg-stone-50 focus:outline-hidden focus:ring-2 focus:ring-stone-400"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs font-medium text-stone-600">Add Members (2 to 6)</label>
                      <span className="text-[11px] text-stone-400">{draftMembers.length} / 6</span>
                    </div>

                    <form onSubmit={handleAddDraftMember} className="flex gap-2 mb-2.5">
                      <input
                        type="text"
                        placeholder="Friend's name (e.g. Aman)"
                        value={memberDraft}
                        onChange={(e) => setMemberDraft(e.target.value)}
                        disabled={draftMembers.length >= 6}
                        className="flex-1 text-sm px-3 py-2 rounded-xl border border-stone-200 bg-stone-50 focus:outline-hidden focus:ring-2 focus:ring-stone-400 disabled:opacity-50"
                      />
                      <button
                        type="submit"
                        disabled={draftMembers.length >= 6}
                        className="px-3 py-2 rounded-xl text-xs font-semibold bg-stone-100 hover:bg-stone-200 text-stone-800 border border-stone-200 disabled:opacity-50"
                      >
                        Add
                      </button>
                    </form>

                    {draftMembers.length === 0 ? (
                      <p className="text-xs text-stone-400 italic">Add 2 to 6 people for this group.</p>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {draftMembers.map((m) => (
                          <span
                            key={m}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-medium bg-stone-50 text-stone-800 border border-stone-200"
                          >
                            {m}
                            <button
                              type="button"
                              onClick={() => setDraftMembers(draftMembers.filter((x) => x !== m))}
                              className="text-stone-400 hover:text-rose-600 font-bold"
                            >
                              ×
                            </button>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={handleCreateGroup}
                    className="w-full py-2.5 px-4 rounded-xl text-sm font-medium bg-stone-900 hover:bg-stone-800 text-white transition-colors flex items-center justify-center space-x-1.5"
                  >
                    <PlusCircle className="w-4 h-4" />
                    <span>Create Group</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Right: User's Private Groups List */}
            <div className="lg:col-span-7">
              <div className="p-5 rounded-2xl border border-stone-200 bg-white shadow-2xs">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center space-x-2">
                    <Users className="w-4 h-4 text-stone-800" />
                    <h2 className="font-semibold text-stone-900 text-sm">Your Groups</h2>
                  </div>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-stone-100 text-stone-600 border border-stone-200">
                    {groups.length}
                  </span>
                </div>

                {groups.length === 0 ? (
                  <div className="text-center py-12 border-2 border-dashed border-stone-200 rounded-xl">
                    <FolderOpen className="w-8 h-8 mx-auto mb-2 text-stone-300" />
                    <p className="text-sm font-medium text-stone-600">No groups yet</p>
                    <p className="text-xs text-stone-400 mt-0.5">
                      Create your first private group on the left to start tracking expenses.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {groups.map((group) => (
                      <div
                        key={group._id}
                        className="p-4 rounded-xl border border-stone-200 bg-stone-50/70 hover:bg-stone-50 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div>
                          <h3 className="font-semibold text-stone-900 text-sm">{group.name}</h3>
                          <div className="flex flex-wrap gap-1.5 mt-1.5">
                            {group.members.map((m) => (
                              <span
                                key={m}
                                className="text-[11px] px-2 py-0.5 rounded-lg bg-white border border-stone-200 text-stone-600 font-medium"
                              >
                                {m}
                              </span>
                            ))}
                          </div>
                        </div>

                        <div className="flex items-center space-x-2 shrink-0">
                          <button
                            onClick={() => openGroup(group)}
                            className="px-3 py-1.5 rounded-xl text-xs font-medium bg-stone-900 hover:bg-stone-800 text-white transition-colors flex items-center space-x-1"
                          >
                            <span>Open</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteGroup(group)}
                            title="Delete Group"
                            className="p-1.5 rounded-lg text-stone-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : (
          /* VIEW 2: EXPENSE PAGE INSIDE SELECTED GROUP */
          <div>
            {/* Group Sub-Header */}
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center space-x-3">
                <button
                  onClick={() => {
                    setSelectedGroup(null)
                    setExpenses([])
                    setError('')
                  }}
                  className="flex items-center space-x-1 px-3 py-1.5 rounded-xl text-xs font-semibold bg-white border border-stone-200 text-stone-700 hover:bg-stone-100 transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>All Groups</span>
                </button>

                {renamingGroup ? (
                  <form onSubmit={handleRenameGroup} className="flex items-center space-x-1.5">
                    <input
                      type="text"
                      value={renameValue}
                      onChange={(e) => setRenameValue(e.target.value)}
                      className="text-sm font-semibold px-2.5 py-1 rounded-lg border border-stone-300 bg-white"
                      autoFocus
                    />
                    <button type="submit" className="p-1 rounded-lg bg-stone-900 text-white">
                      <Check className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setRenamingGroup(false)}
                      className="p-1 rounded-lg bg-stone-200 text-stone-700"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </form>
                ) : (
                  <div className="flex items-center space-x-2">
                    <h2 className="text-lg font-bold text-stone-900">{selectedGroup.name}</h2>
                    <button
                      onClick={() => {
                        setRenameValue(selectedGroup.name)
                        setRenamingGroup(true)
                      }}
                      title="Rename group"
                      className="text-stone-400 hover:text-stone-800 p-1"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Top Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
              <div className="p-4 rounded-2xl border border-stone-200 bg-white shadow-2xs flex items-center space-x-3.5">
                <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-100 flex items-center justify-center">
                  <DollarSign className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs uppercase font-medium text-stone-500">Total Spent</p>
                  <p className="text-xl font-extrabold tracking-tight">₹{totalSpent.toLocaleString()}</p>
                </div>
              </div>

              <div className="p-4 rounded-2xl border border-stone-200 bg-white shadow-2xs flex items-center space-x-3.5">
                <div className="w-11 h-11 rounded-xl bg-stone-100 text-stone-800 border border-stone-200 flex items-center justify-center">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs uppercase font-medium text-stone-500">Group Members</p>
                  <p className="text-xl font-extrabold tracking-tight">
                    {groupMembers.length} <span className="text-xs font-normal text-stone-400">/ 6</span>
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-2xl border border-stone-200 bg-white shadow-2xs flex items-center space-x-3.5">
                <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-700 border border-amber-100 flex items-center justify-center">
                  <Receipt className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs uppercase font-medium text-stone-500">Equal Share</p>
                  <p className="text-xl font-extrabold tracking-tight">
                    ₹{equalShare.toFixed(2)} <span className="text-xs font-normal text-stone-400">/ person</span>
                  </p>
                </div>
              </div>
            </div>

            {/* 2-Column Layout */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left Column: Members & Add Expense */}
              <div className="lg:col-span-5 space-y-6">
                {/* Group Members Card (with Stretch Goal: Add Member) */}
                <div className="p-5 rounded-2xl border border-stone-200 bg-white shadow-2xs">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center space-x-2">
                      <Users className="w-4 h-4 text-stone-800" />
                      <h3 className="font-semibold text-stone-900 text-sm">Members</h3>
                    </div>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-stone-100 text-stone-600 border border-stone-200">
                      {groupMembers.length} of 6
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-1.5 mb-3">
                    {groupMembers.map((name) => (
                      <span
                        key={name}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-medium bg-stone-50 text-stone-800 border border-stone-200"
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-stone-700"></span>
                        {name}
                      </span>
                    ))}
                  </div>

                  {groupMembers.length < 6 && (
                    <form onSubmit={handleAddMemberToGroup} className="flex gap-2 pt-2 border-t border-stone-100">
                      <input
                        type="text"
                        placeholder="Add another member..."
                        value={addMemberInput}
                        onChange={(e) => setAddMemberInput(e.target.value)}
                        className="flex-1 text-xs px-3 py-1.5 rounded-xl border border-stone-200 bg-stone-50 focus:outline-hidden focus:ring-2 focus:ring-stone-400"
                      />
                      <button
                        type="submit"
                        className="px-3 py-1.5 rounded-xl text-xs font-medium bg-stone-900 hover:bg-stone-800 text-white"
                      >
                        Add
                      </button>
                    </form>
                  )}
                </div>

                {/* Add Expense Form */}
                <div className="p-5 rounded-2xl border border-stone-200 bg-white shadow-2xs">
                  <div className="flex items-center space-x-2 mb-4">
                    <PlusCircle className="w-4 h-4 text-stone-800" />
                    <h3 className="font-semibold text-stone-900 text-sm">Add an Expense</h3>
                  </div>

                  <form onSubmit={handleAddExpense} className="space-y-3.5">
                    <div>
                      <label className="block text-xs font-medium text-stone-600 mb-1">Description</label>
                      <input
                        type="text"
                        placeholder="e.g. Dinner, Snacks, Cab"
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        className="w-full text-sm px-3 py-2 rounded-xl border border-stone-200 bg-stone-50 focus:outline-hidden focus:ring-2 focus:ring-stone-400"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-stone-600 mb-1">Amount (₹)</label>
                        <input
                          type="number"
                          min="1"
                          step="any"
                          placeholder="900"
                          value={amount}
                          onChange={(e) => setAmount(e.target.value)}
                          className="w-full text-sm px-3 py-2 rounded-xl border border-stone-200 bg-stone-50 focus:outline-hidden focus:ring-2 focus:ring-stone-400 font-semibold"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-stone-600 mb-1">Paid By</label>
                        <select
                          value={activePaidBy}
                          onChange={(e) => setPaidBy(e.target.value)}
                          className="w-full text-sm px-3 py-2 rounded-xl border border-stone-200 bg-stone-50 focus:outline-hidden focus:ring-2 focus:ring-stone-400"
                        >
                          {groupMembers.map((name) => (
                            <option key={name} value={name}>
                              {name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <button
                      type="submit"
                      className="w-full mt-2 py-2 px-4 rounded-xl text-sm font-medium bg-stone-900 hover:bg-stone-800 text-white transition-colors flex items-center justify-center space-x-1.5"
                    >
                      <PlusCircle className="w-4 h-4" />
                      <span>Add Expense</span>
                    </button>
                  </form>
                </div>
              </div>

              {/* Right Column: Settlements, Balances, Expenses */}
              <div className="lg:col-span-7 space-y-6">
                {/* Who Pays Whom */}
                <div className="p-5 rounded-2xl border border-stone-200 bg-white shadow-2xs">
                  <div className="flex items-center space-x-2 mb-3">
                    <div className="p-1 rounded-lg bg-stone-100 text-stone-800 border border-stone-200">
                      <HandCoins className="w-4 h-4" />
                    </div>
                    <h3 className="font-semibold text-stone-900 text-sm">Who Pays Whom</h3>
                  </div>

                  {expenses.length === 0 ? (
                    <p className="text-xs text-stone-400 py-3 text-center">
                      Add expenses to calculate settlements.
                    </p>
                  ) : settlements.length === 0 ? (
                    <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs flex items-center justify-center space-x-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <span>All settled up! Nobody owes any money.</span>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {settlements.map((s, idx) => (
                        <div
                          key={idx}
                          className="p-2.5 rounded-xl bg-stone-50 border border-stone-200 flex items-center justify-between text-xs"
                        >
                          <div className="flex items-center space-x-1.5">
                            <span className="font-semibold text-stone-900 bg-white px-2 py-0.5 rounded border border-stone-200">
                              {s.from}
                            </span>
                            <ArrowRight className="w-3 h-3 text-stone-400" />
                            <span className="font-semibold text-stone-900 bg-white px-2 py-0.5 rounded border border-stone-200">
                              {s.to}
                            </span>
                          </div>
                          <span className="font-bold font-mono text-stone-900 bg-white px-2 py-0.5 rounded border border-stone-200">
                            ₹{s.amount.toFixed(2)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Balance Breakdown */}
                <div className="p-5 rounded-2xl border border-stone-200 bg-white shadow-2xs">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center space-x-2">
                      <Wallet className="w-4 h-4 text-stone-800" />
                      <h3 className="font-semibold text-stone-900 text-sm">Balance Breakdown</h3>
                    </div>
                    <span className="text-xs text-stone-500">
                      Equal share: <strong className="text-stone-900">₹{equalShare.toFixed(2)}</strong>
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {balances.map((b) => (
                      <div
                        key={b.name}
                        className={`p-3 rounded-xl border ${
                          b.status === 'owed'
                            ? 'bg-emerald-50/70 border-emerald-200'
                            : b.status === 'owes'
                            ? 'bg-rose-50/70 border-rose-200'
                            : 'bg-stone-50 border-stone-200'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-bold text-xs text-stone-900">{b.name}</span>
                          {b.status === 'owed' && (
                            <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded-full flex items-center">
                              <ArrowUpRight className="w-3 h-3 mr-0.5" /> owed
                            </span>
                          )}
                          {b.status === 'owes' && (
                            <span className="text-[10px] font-semibold text-rose-700 bg-rose-100 px-1.5 py-0.5 rounded-full flex items-center">
                              <ArrowDownRight className="w-3 h-3 mr-0.5" /> owes
                            </span>
                          )}
                          {b.status === 'settled' && (
                            <span className="text-[10px] font-medium text-stone-600 bg-stone-200 px-1.5 py-0.5 rounded-full">
                              settled
                            </span>
                          )}
                        </div>

                        <p className="text-[11px] text-stone-500 mb-1">
                          Paid: <span className="font-medium text-stone-700">₹{b.paid.toLocaleString()}</span>
                        </p>

                        <p className="text-xs font-bold font-mono">
                          {b.status === 'owed' && <span className="text-emerald-700">+₹{b.diff.toFixed(2)}</span>}
                          {b.status === 'owes' && <span className="text-rose-700">-₹{b.diff.toFixed(2)}</span>}
                          {b.status === 'settled' && <span className="text-stone-400">₹0.00</span>}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Expenses History */}
                <div className="p-5 rounded-2xl border border-stone-200 bg-white shadow-2xs">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center space-x-2">
                      <Receipt className="w-4 h-4 text-stone-800" />
                      <h3 className="font-semibold text-stone-900 text-sm">Expenses History</h3>
                    </div>
                    <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-stone-100 text-stone-600 border border-stone-200">
                      {expenses.length}
                    </span>
                  </div>

                  {expenses.length === 0 ? (
                    <p className="text-xs text-stone-400 py-6 text-center italic">No expenses added yet.</p>
                  ) : (
                    <div className="divide-y divide-stone-100 max-h-[340px] overflow-y-auto">
                      {expenses.map((exp) => {
                        const isEditing = editingExpenseId === exp._id
                        const formattedDate = exp.date
                          ? new Date(exp.date).toLocaleDateString([], { month: 'short', day: 'numeric' })
                          : 'Today'

                        return (
                          <div key={exp._id} className="py-2.5">
                            {isEditing ? (
                              <div className="p-2.5 rounded-xl bg-stone-50 border border-stone-200 space-y-2">
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                  <input
                                    type="text"
                                    value={editDesc}
                                    onChange={(e) => setEditDesc(e.target.value)}
                                    className="text-xs px-2.5 py-1.5 rounded-lg border border-stone-300 bg-white"
                                  />
                                  <input
                                    type="number"
                                    value={editAmount}
                                    onChange={(e) => setEditAmount(e.target.value)}
                                    className="text-xs px-2.5 py-1.5 rounded-lg border border-stone-300 bg-white font-mono"
                                  />
                                  <select
                                    value={editPaidBy}
                                    onChange={(e) => setEditPaidBy(e.target.value)}
                                    className="text-xs px-2.5 py-1.5 rounded-lg border border-stone-300 bg-white"
                                  >
                                    {groupMembers.map((m) => (
                                      <option key={m} value={m}>
                                        {m}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                                <div className="flex justify-end space-x-2">
                                  <button
                                    onClick={() => setEditingExpenseId(null)}
                                    className="px-2.5 py-1 text-xs text-stone-600 border border-stone-200 rounded-lg bg-white"
                                  >
                                    Cancel
                                  </button>
                                  <button
                                    onClick={() => handleUpdateExpense(exp._id)}
                                    className="px-2.5 py-1 text-xs text-white bg-stone-900 hover:bg-stone-800 rounded-lg flex items-center space-x-1"
                                  >
                                    <Check className="w-3.5 h-3.5" />
                                    <span>Save</span>
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <div className="flex items-center justify-between">
                                <div>
                                  <p className="text-sm font-medium text-stone-900">{exp.description}</p>
                                  <p className="text-xs text-stone-500 flex items-center space-x-1">
                                    <span>
                                      Paid by <strong className="font-semibold text-stone-700">{exp.paidBy}</strong>
                                    </span>
                                    <span>•</span>
                                    <span className="flex items-center gap-0.5 text-stone-400">
                                      <Calendar className="w-3 h-3" />
                                      {formattedDate}
                                    </span>
                                  </p>
                                </div>

                                <div className="flex items-center space-x-2">
                                  <span className="text-sm font-bold text-stone-900 font-mono">
                                    ₹{Number(exp.amount).toLocaleString()}
                                  </span>
                                  <button
                                    onClick={() => {
                                      setEditingExpenseId(exp._id)
                                      setEditDesc(exp.description)
                                      setEditAmount(exp.amount)
                                      setEditPaidBy(exp.paidBy)
                                    }}
                                    title="Edit Expense"
                                    className="text-stone-400 hover:text-stone-800 p-1"
                                  >
                                    <Pencil className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    onClick={() => handleDeleteExpense(exp._id)}
                                    title="Delete Expense"
                                    className="text-stone-400 hover:text-rose-600 p-1"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
