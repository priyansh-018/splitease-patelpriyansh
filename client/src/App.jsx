import React, { useState, useEffect, useMemo, useCallback } from 'react'
import { motion, AnimatePresence, MotionConfig } from 'framer-motion'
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
  User as UserIcon,
  Copy
} from 'lucide-react'
import LandingPage from './LandingPage'
import { SILK_EASE, SILK_SPRING, silkList, silkItem, useSmoothScroll } from './motion'

const rawApiUrl = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/+$/, '')
const API_BASE = rawApiUrl.endsWith('/api') ? rawApiUrl : `${rawApiUrl}/api`
const TOKEN_KEY = 'spliteasy_token'

const AVATAR_TONES = [
  'bg-[#090A0C] text-white',
  'bg-emerald-100 text-emerald-800',
  'bg-neutral-200 text-neutral-800',
  'bg-sky-100 text-sky-800',
  'bg-rose-100 text-rose-800',
  'bg-amber-100 text-amber-800',
]

function getAvatarTone(name) {
  let hash = 0
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash)
  }
  return AVATAR_TONES[Math.abs(hash) % AVATAR_TONES.length]
}

function getInitials(name) {
  return String(name || '')
    .trim()
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
}

function formatMoney(val) {
  const num = Number(val || 0)
  return Number.isInteger(num) ? num.toLocaleString() : num.toFixed(2)
}

function launchConfetti() {
  const colors = ['#10b981', '#090a0c', '#34d399', '#0ea5e9', '#f43f5e']
  const cx = window.innerWidth / 2
  const cy = window.innerHeight / 3

  for (let i = 0; i < 28; i++) {
    const piece = document.createElement('div')
    piece.className = 'confetti-piece'
    const angle = (Math.PI * 2 * i) / 28 + (Math.random() - 0.5) * 0.4
    const dist = 90 + Math.random() * 140
    piece.style.left = `${cx}px`
    piece.style.top = `${cy}px`
    piece.style.backgroundColor = colors[i % colors.length]
    piece.style.setProperty('--tx', `${Math.cos(angle) * dist}px`)
    piece.style.setProperty('--ty', `${Math.sin(angle) * dist - 40}px`)
    piece.style.setProperty('--rot', `${Math.round(Math.random() * 520 - 260)}deg`)
    document.body.appendChild(piece)
    setTimeout(() => piece.remove(), 950)
  }
}

export default function App() {
  useSmoothScroll()

  // --- Auth & View State ---
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY) || '')
  const [user, setUser] = useState(null)
  const [authChecking, setAuthChecking] = useState(!!localStorage.getItem(TOKEN_KEY))
  const [loggedOutView, setLoggedOutView] = useState('landing') // 'landing' | 'auth'
  const [authMode, setAuthMode] = useState('login') // 'login' | 'register'
  const [authName, setAuthName] = useState('')
  const [authEmail, setAuthEmail] = useState('')
  const [authPassword, setAuthPassword] = useState('')
  const [authSubmitting, setAuthSubmitting] = useState(false)

  // --- App Data State ---
  const [groups, setGroups] = useState([])
  const [selectedGroup, setSelectedGroup] = useState(null)
  const [expenses, setExpenses] = useState([])
  const [settlementData, setSettlementData] = useState({
    total: 0,
    sharePerPerson: 0,
    balances: [],
    payments: [],
  })
  const [loading, setLoading] = useState(false)
  const [payingKey, setPayingKey] = useState('')
  const [copiedSummary, setCopiedSummary] = useState(false)
  const [error, setError] = useState('')

  // --- Create Group Form State ---
  const [groupNameInput, setGroupNameInput] = useState('')
  const [memberDraft, setMemberDraft] = useState('')
  const [draftMembers, setDraftMembers] = useState([])

  // --- Group Rename / Add Member ---
  const [renamingGroup, setRenamingGroup] = useState(false)
  const [renameValue, setRenameValue] = useState('')
  const [addMemberInput, setAddMemberInput] = useState('')

  // --- Expense Form State ---
  const [description, setDescription] = useState('')
  const [amount, setAmount] = useState('')
  const [paidBy, setPaidBy] = useState('')
  const [splitAmong, setSplitAmong] = useState([])

  // --- Edit Expense State ---
  const [editingExpenseId, setEditingExpenseId] = useState(null)
  const [editDesc, setEditDesc] = useState('')
  const [editAmount, setEditAmount] = useState('')
  const [editPaidBy, setEditPaidBy] = useState('')
  const [editSplitAmong, setEditSplitAmong] = useState([])

  // --- Logout Helper (always sends logged-out user to login screen) ---
  const logout = useCallback((message = '') => {
    localStorage.removeItem(TOKEN_KEY)
    setToken('')
    setUser(null)
    setGroups([])
    setSelectedGroup(null)
    setExpenses([])
    setSettlementData({ total: 0, sharePerPerson: 0, balances: [], payments: [] })
    setLoggedOutView('auth')
    setAuthMode('login')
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

  // --- Fetch both expenses & settlements for active group ---
  const refreshGroupDetails = useCallback(
    async (groupId) => {
      const [expData, settleData] = await Promise.all([
        apiFetch(`/groups/${groupId}/expenses`),
        apiFetch(`/groups/${groupId}/settlements`),
      ])
      setExpenses(expData)
      setSettlementData(settleData)
      return settleData
    },
    [apiFetch]
  )

  const openGroup = async (group) => {
    setSelectedGroup(group)
    setPaidBy(group.members[0] || '')
    setSplitAmong(group.members)
    setRenamingGroup(false)
    setAddMemberInput('')
    setEditingExpenseId(null)
    setLoading(true)
    setError('')

    try {
      await refreshGroupDetails(group._id)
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
        setSettlementData({ total: 0, sharePerPerson: 0, balances: [], payments: [] })
      }
    } catch (err) {
      setError(err.message)
    }
  }

  // --- Rename Group & Add Member ---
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
      setSplitAmong(updated.members)
      setAddMemberInput('')
      await refreshGroupDetails(updated._id)
    } catch (err) {
      setError(err.message)
    }
  }

  // --- Split Toggle Helpers ---
  const groupMembers = useMemo(() => selectedGroup?.members || [], [selectedGroup])
  const activePaidBy = groupMembers.includes(paidBy) ? paidBy : groupMembers[0] || ''
  const activeSplitAmong = useMemo(() => {
    const valid = splitAmong.filter((m) => groupMembers.includes(m))
    return valid.length > 0 ? valid : groupMembers
  }, [splitAmong, groupMembers])

  const toggleSplitMember = (member, currentList, setter) => {
    if (currentList.includes(member)) {
      if (currentList.length <= 1) {
        setError('At least 1 member must share this expense.')
        return
      }
      setter(currentList.filter((m) => m !== member))
    } else {
      setter([...currentList, member])
    }
    setError('')
  }

  // --- Expense Handlers ---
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

    const isEveryone = activeSplitAmong.length === groupMembers.length

    try {
      await apiFetch(`/groups/${selectedGroup._id}/expenses`, {
        method: 'POST',
        body: JSON.stringify({
          description: description.trim(),
          amount: numAmount,
          paidBy: activePaidBy,
          splitAmong: isEveryone ? [] : activeSplitAmong,
        }),
      })
      await refreshGroupDetails(selectedGroup._id)
      setDescription('')
      setAmount('')
      setSplitAmong(groupMembers)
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

    const validEditSplit = editSplitAmong.filter((m) => groupMembers.includes(m))
    const isEveryone = validEditSplit.length === 0 || validEditSplit.length === groupMembers.length

    try {
      await apiFetch(`/groups/${selectedGroup._id}/expenses/${expenseId}`, {
        method: 'PUT',
        body: JSON.stringify({
          description: editDesc.trim(),
          amount: numAmount,
          paidBy: editPaidBy,
          splitAmong: isEveryone ? [] : validEditSplit,
        }),
      })
      await refreshGroupDetails(selectedGroup._id)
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
      await refreshGroupDetails(selectedGroup._id)
    } catch (err) {
      setError(err.message)
    }
  }

  // --- Mark Payment as Paid ---
  const handleMarkAsPaid = async (payment) => {
    const key = `${payment.from}->${payment.to}`
    setPayingKey(key)
    setError('')
    try {
      await apiFetch(`/groups/${selectedGroup._id}/settlements/pay`, {
        method: 'POST',
        body: JSON.stringify({
          from: payment.from,
          to: payment.to,
          amount: payment.amount,
        }),
      })
      const updated = await refreshGroupDetails(selectedGroup._id)
      if (updated.payments.length === 0) {
        launchConfetti()
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setPayingKey('')
    }
  }

  // --- Copy Chat Summary ---
  const handleCopySummary = async () => {
    if (!selectedGroup) return
    const lines = [
      `SplitEasy — ${selectedGroup.name}`,
      `Total: ₹${formatMoney(settlementData.total)} | Share: ₹${formatMoney(settlementData.sharePerPerson)}/person`,
      '',
      ...(settlementData.payments.length === 0
        ? ['All settled up!']
        : settlementData.payments.map((p) => `• ${p.from} pays ${p.to} ₹${formatMoney(p.amount)}`)),
    ]
    try {
      await navigator.clipboard.writeText(lines.join('\n'))
      setCopiedSummary(true)
      setTimeout(() => setCopiedSummary(false), 1800)
    } catch {
      setError('Could not copy to clipboard.')
    }
  }

  const maxPaid = useMemo(() => {
    const maxVal = Math.max(...settlementData.balances.map((b) => Math.max(b.paid, b.share)), 0)
    return maxVal > 0 ? maxVal : 1
  }, [settlementData.balances])

  // --- Loading Auth Check Screen ---
  if (authChecking) {
    return (
      <div className="min-h-screen bg-white text-[#090A0C] flex items-center justify-center">
        <div className="flex items-center space-x-2 text-sm text-neutral-600 bg-[#F4F5F7] px-5 py-3 rounded-full border border-black/5">
          <Loader2 className="w-4 h-4 animate-spin text-[#090A0C]" />
          <span>Checking your session...</span>
        </div>
      </div>
    )
  }

  // --- Logged-Out: Landing Page OR Focused Login/Register Screen ---
  if (!user) {
    if (loggedOutView === 'landing') {
      return (
        <MotionConfig reducedMotion="user">
          <LandingPage
            onOpenAuth={(mode) => {
              setAuthMode(mode)
              setLoggedOutView('auth')
              setError('')
            }}
          />
        </MotionConfig>
      )
    }

    return (
      <MotionConfig reducedMotion="user">
        <div className="min-h-screen bg-[#F4F5F7] text-[#090A0C] flex flex-col justify-center items-center px-4 py-10">
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.65, ease: SILK_EASE }}
            className="w-full max-w-md"
          >
          <div className="flex items-center justify-between mb-6">
            <button
              type="button"
              onClick={() => {
                setLoggedOutView('landing')
                setError('')
              }}
              className="flex items-center space-x-1 text-xs font-semibold text-neutral-600 hover:text-[#090A0C]"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Home</span>
            </button>

            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 rounded-xl bg-[#090A0C] text-white flex items-center justify-center">
                <Wallet className="w-4 h-4 text-emerald-400" />
              </div>
              <h1 className="text-lg font-extrabold tracking-tight uppercase">SplitEasy</h1>
            </div>

            <div className="w-12" />
          </div>

          <div className="p-6 sm:p-7 rounded-[28px] border border-black/5 bg-white shadow-xl shadow-black/5">
            <div className="grid grid-cols-2 gap-1 p-1 bg-[#F4F5F7] rounded-full mb-5 text-xs font-semibold">
              <button
                type="button"
                onClick={() => {
                  setAuthMode('login')
                  setError('')
                }}
                className={`py-2 rounded-full transition-all flex items-center justify-center space-x-1.5 ${
                  authMode === 'login' ? 'bg-[#090A0C] text-white shadow-xs' : 'text-neutral-500 hover:text-[#090A0C]'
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
                className={`py-2 rounded-full transition-all flex items-center justify-center space-x-1.5 ${
                  authMode === 'register' ? 'bg-[#090A0C] text-white shadow-xs' : 'text-neutral-500 hover:text-[#090A0C]'
                }`}
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Create Account</span>
              </button>
            </div>

            {error && (
              <div className="mb-4 p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center space-x-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleAuthSubmit} className="space-y-4">
              {authMode === 'register' && (
                <div>
                  <label className="block text-xs font-medium text-neutral-600 mb-1">Full Name</label>
                  <div className="relative">
                    <UserIcon className="w-4 h-4 text-neutral-400 absolute left-3.5 top-3" />
                    <input
                      type="text"
                      placeholder="e.g. Aman Sharma"
                      value={authName}
                      onChange={(e) => setAuthName(e.target.value)}
                      className="w-full text-sm pl-10 pr-3 py-2.5 rounded-2xl border border-neutral-200 bg-[#F4F5F7] focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-[#090A0C]"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-neutral-600 mb-1">Email Address</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-neutral-400 absolute left-3.5 top-3" />
                  <input
                    type="email"
                    placeholder="you@example.com"
                    value={authEmail}
                    onChange={(e) => setAuthEmail(e.target.value)}
                    className="w-full text-sm pl-10 pr-3 py-2.5 rounded-2xl border border-neutral-200 bg-[#F4F5F7] focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-[#090A0C]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-600 mb-1">Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-neutral-400 absolute left-3.5 top-3" />
                  <input
                    type="password"
                    placeholder={authMode === 'register' ? 'At least 6 characters' : 'Enter your password'}
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    className="w-full text-sm pl-10 pr-3 py-2.5 rounded-2xl border border-neutral-200 bg-[#F4F5F7] focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-[#090A0C]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={authSubmitting}
                className="w-full py-3 px-4 rounded-full text-xs sm:text-sm font-semibold bg-[#090A0C] hover:bg-neutral-800 text-white transition-all flex items-center justify-center space-x-2 disabled:opacity-50"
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
        </motion.div>
      </div>
      </MotionConfig>
    )
  }

  return (
    <MotionConfig reducedMotion="user">
    <div className="min-h-screen bg-[#F4F5F7] text-[#090A0C] pb-16">
      {/* Frosted-Glass Sticky Navbar */}
      <header className="border-b border-black/5 bg-white/80 backdrop-blur-xl sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              setSelectedGroup(null)
              setExpenses([])
              setSettlementData({ total: 0, sharePerPerson: 0, balances: [], payments: [] })
              setError('')
            }}
            className="flex items-center space-x-2.5 hover:opacity-80 transition-opacity"
          >
            <div className="w-8 h-8 rounded-xl bg-[#090A0C] text-white flex items-center justify-center">
              <Wallet className="w-4 h-4 text-emerald-400" />
            </div>
            <h1 className="text-base font-extrabold tracking-tight uppercase">SplitEasy</h1>
          </button>

          <div className="flex items-center space-x-2.5">
            <div className="hidden sm:flex items-center space-x-2 bg-[#F4F5F7] px-3 py-1.5 rounded-full border border-black/5">
              <span className="w-5 h-5 rounded-full bg-[#090A0C] text-white text-[10px] font-bold flex items-center justify-center">
                {getInitials(user.name)}
              </span>
              <span className="text-xs font-semibold text-[#090A0C]">{user.name}</span>
            </div>
            <button
              onClick={() => logout('')}
              className="flex items-center space-x-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold text-white bg-[#090A0C] hover:bg-neutral-800 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {/* Error Alert */}
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="mb-6 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs sm:text-sm flex items-center justify-between gap-2"
            >
              <div className="flex items-center space-x-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                <span>{error}</span>
              </div>
              <button onClick={() => setError('')} className="font-bold text-xs shrink-0 text-rose-500 hover:text-rose-700">
                Dismiss
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Loading Bar */}
        {loading && (
          <div className="mb-4 p-2.5 text-center text-xs text-neutral-500 flex items-center justify-center space-x-2">
            <Loader2 className="w-4 h-4 animate-spin text-[#090A0C]" />
            <span>Syncing with server...</span>
          </div>
        )}

        {/* VIEW 1: GROUPS LIST & CREATE GROUP */}
        <AnimatePresence mode="wait">
          {!selectedGroup ? (
            <motion.div
              key="groups-dashboard"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25 }}
              className="space-y-6"
            >
              {/* Dark Obsidian Overview Banner */}
              <div className="obsidian-glow rounded-[28px] text-white p-6 sm:p-8 border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <span className="inline-block px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[11px] font-semibold mb-2">
                    Private Workspace
                  </span>
                  <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
                    Welcome back, {user.name.split(' ')[0]}
                  </h2>
                  <p className="text-xs sm:text-sm text-neutral-400 mt-1">
                    Open a group to add bills, view balances, and settle up in one tap.
                  </p>
                </div>
                <div className="dark-glass-card rounded-2xl px-5 py-3.5 shrink-0">
                  <p className="text-[11px] uppercase tracking-wider text-neutral-400">Active Groups</p>
                  <p className="text-2xl font-extrabold font-mono text-emerald-400 mt-0.5">{groups.length}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Create Group Card */}
                <div className="lg:col-span-5">
                  <div className="p-6 rounded-[26px] border border-black/5 bg-white shadow-xs">
                    <div className="flex items-center space-x-2 mb-4">
                      <PlusCircle className="w-4 h-4 text-[#090A0C]" />
                      <h3 className="font-bold text-sm">Create a New Group</h3>
                    </div>

                    <div className="space-y-4">
                      <div>
                        <label className="block text-xs font-medium text-neutral-600 mb-1">Group Name</label>
                        <input
                          type="text"
                          placeholder="e.g. Goa Trip, Flat 4B, Hostel Room"
                          value={groupNameInput}
                          onChange={(e) => setGroupNameInput(e.target.value)}
                          className="w-full text-sm px-3.5 py-2.5 rounded-2xl border border-neutral-200 bg-[#F4F5F7] focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-[#090A0C]"
                        />
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="text-xs font-medium text-neutral-600">Add Members (2 to 6)</label>
                          <span className="text-[11px] font-mono text-neutral-400">{draftMembers.length}/6</span>
                        </div>

                        <form onSubmit={handleAddDraftMember} className="flex gap-2 mb-2.5">
                          <input
                            type="text"
                            placeholder="Friend's name (e.g. Aman)"
                            value={memberDraft}
                            onChange={(e) => setMemberDraft(e.target.value)}
                            disabled={draftMembers.length >= 6}
                            className="flex-1 text-sm px-3.5 py-2 rounded-2xl border border-neutral-200 bg-[#F4F5F7] focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-[#090A0C] disabled:opacity-50"
                          />
                          <button
                            type="submit"
                            disabled={draftMembers.length >= 6}
                            className="px-4 py-2 rounded-full text-xs font-semibold bg-neutral-100 hover:bg-neutral-200 text-[#090A0C] border border-black/5 disabled:opacity-50"
                          >
                            Add
                          </button>
                        </form>

                        {draftMembers.length === 0 ? (
                          <p className="text-xs text-neutral-400 italic">Add 2 to 6 people for this group.</p>
                        ) : (
                          <div className="flex flex-wrap gap-1.5">
                            {draftMembers.map((m) => (
                              <span
                                key={m}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-[#F4F5F7] text-[#090A0C] border border-black/5"
                              >
                                <span className={`w-4 h-4 rounded-full text-[9px] font-bold flex items-center justify-center ${getAvatarTone(m)}`}>
                                  {getInitials(m)}
                                </span>
                                {m}
                                <button
                                  type="button"
                                  onClick={() => setDraftMembers(draftMembers.filter((x) => x !== m))}
                                  className="text-neutral-400 hover:text-rose-600 font-bold"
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
                        className="w-full py-3 px-4 rounded-full text-xs sm:text-sm font-semibold bg-[#090A0C] hover:bg-neutral-800 text-white transition-all flex items-center justify-center space-x-1.5"
                      >
                        <PlusCircle className="w-4 h-4" />
                        <span>Create Group</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* User's Groups List */}
                <div className="lg:col-span-7">
                  <div className="p-6 rounded-[26px] border border-black/5 bg-white shadow-xs">
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center space-x-2">
                        <Users className="w-4 h-4 text-[#090A0C]" />
                        <h3 className="font-bold text-sm">Your Groups</h3>
                      </div>
                      <span className="text-xs font-mono px-2.5 py-0.5 rounded-full bg-[#F4F5F7] text-neutral-600">
                        {groups.length}
                      </span>
                    </div>

                    {groups.length === 0 ? (
                      <div className="text-center py-12 border-2 border-dashed border-neutral-200 rounded-2xl">
                        <FolderOpen className="w-8 h-8 mx-auto mb-2 text-neutral-300" />
                        <p className="text-sm font-semibold text-neutral-700">No groups yet</p>
                        <p className="text-xs text-neutral-400 mt-0.5">
                          Create your first private group on the left to start tracking expenses.
                        </p>
                      </div>
                    ) : (
                      <motion.div
                        variants={silkList}
                        initial="hidden"
                        animate="visible"
                        className="space-y-3"
                      >
                        {groups.map((group) => (
                          <motion.div
                            key={group._id}
                            variants={silkItem}
                            whileHover={{ y: -3 }}
                            transition={SILK_SPRING}
                            className="p-4 rounded-2xl border border-black/5 bg-[#F4F5F7] hover:bg-white hover:shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                          >
                            <div>
                              <h4 className="font-bold text-sm text-[#090A0C]">{group.name}</h4>
                              <div className="flex flex-wrap gap-1.5 mt-2">
                                {group.members.map((m) => (
                                  <span
                                    key={m}
                                    className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full bg-white border border-black/5 text-neutral-700 font-medium"
                                  >
                                    <span className={`w-3.5 h-3.5 rounded-full text-[8px] font-bold flex items-center justify-center ${getAvatarTone(m)}`}>
                                      {getInitials(m)}
                                    </span>
                                    {m}
                                  </span>
                                ))}
                              </div>
                            </div>

                            <div className="flex items-center space-x-2 shrink-0">
                              <button
                                onClick={() => openGroup(group)}
                                className="px-4 py-2 rounded-full text-xs font-semibold bg-[#090A0C] hover:bg-neutral-800 text-white transition-colors flex items-center space-x-1"
                              >
                                <span>Open</span>
                                <ArrowRight className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => handleDeleteGroup(group)}
                                title="Delete Group"
                                className="p-2 rounded-full text-neutral-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </motion.div>
                        ))}
                      </motion.div>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          ) : (
            /* VIEW 2: EXPENSE & SETTLE UP PAGE INSIDE SELECTED GROUP */
            <motion.div
              key="group-detail"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25 }}
            >
              {/* Group Sub-Header */}
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    onClick={() => {
                      setSelectedGroup(null)
                      setExpenses([])
                      setSettlementData({ total: 0, sharePerPerson: 0, balances: [], payments: [] })
                      setError('')
                    }}
                    className="flex items-center space-x-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-white border border-black/5 text-neutral-700 hover:bg-neutral-100 transition-colors shadow-2xs"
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
                        className="text-sm font-semibold px-3 py-1 rounded-full border border-neutral-300 bg-white"
                        autoFocus
                      />
                      <button type="submit" className="p-1.5 rounded-full bg-[#090A0C] text-white">
                        <Check className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setRenamingGroup(false)}
                        className="p-1.5 rounded-full bg-neutral-200 text-neutral-700"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </form>
                  ) : (
                    <div className="flex items-center space-x-2">
                      <h2 className="text-xl font-extrabold tracking-tight">{selectedGroup.name}</h2>
                      <button
                        onClick={() => {
                          setRenameValue(selectedGroup.name)
                          setRenamingGroup(true)
                        }}
                        title="Rename group"
                        className="text-neutral-400 hover:text-[#090A0C] p-1"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Obsidian Dark Summary Bento Strip */}
              <div className="obsidian-glow rounded-[26px] text-white p-5 sm:p-6 mb-6 border border-white/10 grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="dark-glass-card rounded-2xl p-4 flex items-center space-x-3.5">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-400/20 flex items-center justify-center">
                    <DollarSign className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-[11px] uppercase tracking-wider font-medium text-neutral-400">Total Spent</p>
                    <p className="text-2xl font-extrabold font-mono tracking-tight">
                      ₹{formatMoney(settlementData.total)}
                    </p>
                  </div>
                </div>

                <div className="dark-glass-card rounded-2xl p-4 flex items-center space-x-3.5">
                  <div className="w-10 h-10 rounded-xl bg-white/10 text-white border border-white/15 flex items-center justify-center">
                    <Users className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-[11px] uppercase tracking-wider font-medium text-neutral-400">Group Members</p>
                    <p className="text-2xl font-extrabold font-mono tracking-tight">
                      {groupMembers.length}{' '}
                      <span className="text-xs font-sans font-normal text-neutral-400">/ 6</span>
                    </p>
                  </div>
                </div>

                <div className="dark-glass-card rounded-2xl p-4 flex items-center space-x-3.5">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-300 border border-emerald-400/20 flex items-center justify-center">
                    <Receipt className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-[11px] uppercase tracking-wider font-medium text-neutral-400">Share Per Person</p>
                    <p className="text-2xl font-extrabold font-mono tracking-tight">
                      ₹{formatMoney(settlementData.sharePerPerson)}
                    </p>
                  </div>
                </div>
              </div>

              {/* 2-Column Layout */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Left Column: Members & Add Expense */}
                <div className="lg:col-span-5 space-y-6">
                  {/* Group Members Card */}
                  <div className="p-5 sm:p-6 rounded-[26px] border border-black/5 bg-white shadow-xs">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center space-x-2">
                        <Users className="w-4 h-4 text-[#090A0C]" />
                        <h3 className="font-bold text-sm">Members</h3>
                      </div>
                      <span className="text-xs font-mono px-2.5 py-0.5 rounded-full bg-[#F4F5F7] text-neutral-600">
                        {groupMembers.length}/6
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-1.5 mb-3">
                      {groupMembers.map((name) => (
                        <span
                          key={name}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-[#F4F5F7] text-[#090A0C] border border-black/5"
                        >
                          <span className={`w-4 h-4 rounded-full text-[9px] font-bold flex items-center justify-center ${getAvatarTone(name)}`}>
                            {getInitials(name)}
                          </span>
                          {name}
                        </span>
                      ))}
                    </div>

                    {groupMembers.length < 6 && (
                      <form onSubmit={handleAddMemberToGroup} className="flex gap-2 pt-3 border-t border-neutral-100">
                        <input
                          type="text"
                          placeholder="Add another member..."
                          value={addMemberInput}
                          onChange={(e) => setAddMemberInput(e.target.value)}
                          className="flex-1 text-xs px-3.5 py-2 rounded-full border border-neutral-200 bg-[#F4F5F7] focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-[#090A0C]"
                        />
                        <button
                          type="submit"
                          className="px-4 py-2 rounded-full text-xs font-semibold bg-[#090A0C] hover:bg-neutral-800 text-white"
                        >
                          Add
                        </button>
                      </form>
                    )}
                  </div>

                  {/* Add Expense Form */}
                  <div className="p-5 sm:p-6 rounded-[26px] border border-black/5 bg-white shadow-xs">
                    <div className="flex items-center space-x-2 mb-4">
                      <PlusCircle className="w-4 h-4 text-[#090A0C]" />
                      <h3 className="font-bold text-sm">Add an Expense</h3>
                    </div>

                    <form onSubmit={handleAddExpense} className="space-y-3.5">
                      <div>
                        <label className="block text-xs font-medium text-neutral-600 mb-1">Description</label>
                        <input
                          type="text"
                          placeholder="e.g. Dinner, Snacks, Cab"
                          value={description}
                          onChange={(e) => setDescription(e.target.value)}
                          className="w-full text-sm px-3.5 py-2.5 rounded-2xl border border-neutral-200 bg-[#F4F5F7] focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-[#090A0C]"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-medium text-neutral-600 mb-1">Amount (₹)</label>
                          <input
                            type="number"
                            min="1"
                            step="any"
                            placeholder="900"
                            value={amount}
                            onChange={(e) => setAmount(e.target.value)}
                            className="w-full text-sm px-3.5 py-2.5 rounded-2xl border border-neutral-200 bg-[#F4F5F7] focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-[#090A0C] font-semibold font-mono"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-neutral-600 mb-1">Paid By</label>
                          <select
                            value={activePaidBy}
                            onChange={(e) => setPaidBy(e.target.value)}
                            className="w-full text-sm px-3.5 py-2.5 rounded-2xl border border-neutral-200 bg-[#F4F5F7] focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-[#090A0C]"
                          >
                            {groupMembers.map((name) => (
                              <option key={name} value={name}>
                                {name}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      {/* Split Among */}
                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <label className="text-xs font-medium text-neutral-600">Split Among</label>
                          <button
                            type="button"
                            onClick={() => setSplitAmong(groupMembers)}
                            className="text-[11px] font-semibold text-emerald-700 hover:text-emerald-800"
                          >
                            Select all
                          </button>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {groupMembers.map((member) => {
                            const selected = activeSplitAmong.includes(member)
                            return (
                              <button
                                key={member}
                                type="button"
                                onClick={() => toggleSplitMember(member, activeSplitAmong, setSplitAmong)}
                                className={`px-3 py-1 rounded-full text-xs font-semibold border transition-all ${
                                  selected
                                    ? 'bg-[#090A0C] text-white border-[#090A0C]'
                                    : 'bg-[#F4F5F7] text-neutral-500 border-black/5 hover:bg-neutral-200'
                                }`}
                              >
                                {member}
                              </button>
                            )
                          })}
                        </div>
                      </div>

                      <button
                        type="submit"
                        className="w-full mt-2 py-3 px-4 rounded-full text-xs sm:text-sm font-semibold bg-[#090A0C] hover:bg-neutral-800 text-white transition-all flex items-center justify-center space-x-1.5"
                      >
                        <PlusCircle className="w-4 h-4" />
                        <span>Add Expense</span>
                      </button>
                    </form>
                  </div>
                </div>

                {/* Right Column: Settle Up, Balances, Expenses */}
                <div className="lg:col-span-7 space-y-6">
                  {/* Settle Up Section */}
                  <div className="p-5 sm:p-6 rounded-[26px] border border-black/5 bg-white shadow-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                      <div className="flex items-center space-x-2">
                        <div className="p-1.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <HandCoins className="w-4 h-4" />
                        </div>
                        <h3 className="font-bold text-sm">Settle Up</h3>
                      </div>
                      <div className="flex items-center space-x-2">
                        <span className="text-[11px] font-mono text-neutral-400">
                          {settlementData.payments.length === 0
                            ? '0 left'
                            : `${settlementData.payments.length} transfer${settlementData.payments.length > 1 ? 's' : ''}`}
                        </span>
                        <button
                          type="button"
                          onClick={handleCopySummary}
                          className="inline-flex items-center space-x-1 px-3 py-1 rounded-full text-[11px] font-semibold bg-[#F4F5F7] hover:bg-neutral-200 text-neutral-700 transition-colors"
                        >
                          {copiedSummary ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                          <span>{copiedSummary ? 'Copied!' : 'Copy'}</span>
                        </button>
                      </div>
                    </div>

                    {settlementData.payments.length === 0 ? (
                      <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl text-emerald-800 text-xs flex items-center justify-center space-x-1.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        <span className="font-semibold">All settled! There is nothing left to pay.</span>
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        <AnimatePresence>
                          {settlementData.payments.map((p) => {
                            const key = `${p.from}->${p.to}`
                            const isPaying = payingKey === key
                            return (
                              <motion.div
                                key={key}
                                layout
                                initial={{ opacity: 0, y: 6 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, scale: 0.96 }}
                                className="p-3.5 rounded-2xl bg-[#F4F5F7] border border-black/5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                              >
                                <p className="text-xs sm:text-sm text-neutral-700 flex flex-wrap items-center gap-1.5">
                                  <strong className="font-bold text-[#090A0C]">{p.from}</strong>
                                  <span>pays</span>
                                  <strong className="font-bold text-[#090A0C]">{p.to}</strong>
                                  <span className="font-bold font-mono text-[#090A0C] bg-white px-2.5 py-0.5 rounded-full border border-black/5">
                                    ₹{formatMoney(p.amount)}
                                  </span>
                                </p>
                                <button
                                  type="button"
                                  disabled={isPaying}
                                  onClick={() => handleMarkAsPaid(p)}
                                  className="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-[#090A0C] hover:bg-emerald-700 text-white transition-colors flex items-center justify-center space-x-1 shrink-0 disabled:opacity-50"
                                >
                                  {isPaying ? (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                  ) : (
                                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                                  )}
                                  <span>Mark as paid</span>
                                </button>
                              </motion.div>
                            )
                          })}
                        </AnimatePresence>
                      </div>
                    )}
                  </div>

                  {/* Balance Breakdown */}
                  <div className="p-5 sm:p-6 rounded-[26px] border border-black/5 bg-white shadow-xs">
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center space-x-2">
                        <Wallet className="w-4 h-4 text-[#090A0C]" />
                        <h3 className="font-bold text-sm">Balance Breakdown</h3>
                      </div>
                      <span className="text-xs text-neutral-500">
                        Equal share:{' '}
                        <strong className="font-mono text-[#090A0C]">₹{formatMoney(settlementData.sharePerPerson)}</strong>
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {settlementData.balances.map((b, idx) => {
                        const status = b.balance > 0.01 ? 'owed' : b.balance < -0.01 ? 'owes' : 'settled'
                        const diff = Math.abs(b.balance)
                        const barPct = Math.min(100, Math.round((b.paid / maxPaid) * 100))

                        return (
                          <motion.div
                            key={b.name}
                            initial={{ opacity: 0, y: 14, scale: 0.95 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            transition={{ type: 'spring', stiffness: 260, damping: 22, delay: idx * 0.05 }}
                            className={`p-3.5 rounded-2xl border ${
                              status === 'owed'
                                ? 'bg-emerald-50/70 border-emerald-200'
                                : status === 'owes'
                                ? 'bg-rose-50/70 border-rose-200'
                                : 'bg-[#F4F5F7] border-black/5'
                            }`}
                          >
                            <div className="flex items-center justify-between mb-2">
                              <div className="flex items-center space-x-1.5 min-w-0">
                                <span className={`w-5 h-5 rounded-full text-[9px] font-bold flex items-center justify-center shrink-0 ${getAvatarTone(b.name)}`}>
                                  {getInitials(b.name)}
                                </span>
                                <span className="font-bold text-xs text-[#090A0C] truncate">{b.name}</span>
                              </div>
                              {status === 'owed' && (
                                <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded-full flex items-center shrink-0">
                                  <ArrowUpRight className="w-3 h-3 mr-0.5" /> owed
                                </span>
                              )}
                              {status === 'owes' && (
                                <span className="text-[10px] font-semibold text-rose-700 bg-rose-100 px-1.5 py-0.5 rounded-full flex items-center shrink-0">
                                  <ArrowDownRight className="w-3 h-3 mr-0.5" /> owes
                                </span>
                              )}
                              {status === 'settled' && (
                                <span className="text-[10px] font-medium text-neutral-600 bg-neutral-200 px-1.5 py-0.5 rounded-full shrink-0">
                                  settled
                                </span>
                              )}
                            </div>

                            <div className="w-full h-1.5 rounded-full bg-black/10 overflow-hidden mb-2.5">
                              <motion.div
                                initial={{ width: 0 }}
                                animate={{ width: `${barPct}%` }}
                                transition={{ duration: 0.45, ease: 'easeOut' }}
                                className={`h-full rounded-full ${
                                  status === 'owed'
                                    ? 'bg-emerald-500'
                                    : status === 'owes'
                                    ? 'bg-rose-400'
                                    : 'bg-neutral-500'
                                }`}
                              />
                            </div>

                            <div className="flex items-center justify-between text-[11px]">
                              <span className="text-neutral-500">
                                Paid <span className="font-mono font-semibold text-neutral-700">₹{formatMoney(b.paid)}</span>
                              </span>
                              <span className="text-xs font-bold font-mono">
                                {status === 'owed' && <span className="text-emerald-700">+₹{formatMoney(diff)}</span>}
                                {status === 'owes' && <span className="text-rose-700">-₹{formatMoney(diff)}</span>}
                                {status === 'settled' && <span className="text-neutral-400">₹0</span>}
                              </span>
                            </div>
                          </motion.div>
                        )
                      })}
                    </div>
                  </div>

                  {/* Expenses History */}
                  <div className="p-5 sm:p-6 rounded-[26px] border border-black/5 bg-white shadow-xs">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center space-x-2">
                        <Receipt className="w-4 h-4 text-[#090A0C]" />
                        <h3 className="font-bold text-sm">Expenses History</h3>
                      </div>
                      <span className="text-xs font-mono font-medium px-2.5 py-0.5 rounded-full bg-[#F4F5F7] text-neutral-600">
                        {expenses.length}
                      </span>
                    </div>

                    {expenses.length === 0 ? (
                      <p className="text-xs text-neutral-400 py-6 text-center italic">No expenses added yet.</p>
                    ) : (
                      <div className="divide-y divide-neutral-100 max-h-[360px] overflow-y-auto">
                        {expenses.map((exp, idx) => {
                          const isEditing = editingExpenseId === exp._id
                          const formattedDate = exp.date
                            ? new Date(exp.date).toLocaleDateString([], { month: 'short', day: 'numeric' })
                            : 'Today'
                          const customSplit =
                            !exp.isSettlement &&
                            Array.isArray(exp.splitAmong) &&
                            exp.splitAmong.length > 0 &&
                            exp.splitAmong.length < groupMembers.length

                          return (
                            <motion.div
                              key={exp._id}
                              initial={{ opacity: 0, y: 10 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ type: 'spring', stiffness: 280, damping: 24, delay: Math.min(idx * 0.04, 0.25) }}
                              className="py-3"
                            >
                              {isEditing ? (
                                <div className="p-3 rounded-2xl bg-[#F4F5F7] border border-black/5 space-y-2.5">
                                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                    <input
                                      type="text"
                                      value={editDesc}
                                      onChange={(e) => setEditDesc(e.target.value)}
                                      className="text-xs px-3 py-2 rounded-xl border border-neutral-200 bg-white"
                                    />
                                    <input
                                      type="number"
                                      value={editAmount}
                                      onChange={(e) => setEditAmount(e.target.value)}
                                      className="text-xs px-3 py-2 rounded-xl border border-neutral-200 bg-white font-mono"
                                    />
                                    <select
                                      value={editPaidBy}
                                      onChange={(e) => setEditPaidBy(e.target.value)}
                                      className="text-xs px-3 py-2 rounded-xl border border-neutral-200 bg-white"
                                    >
                                      {groupMembers.map((m) => (
                                        <option key={m} value={m}>
                                          {m}
                                        </option>
                                      ))}
                                    </select>
                                  </div>
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <span className="text-[11px] text-neutral-500 mr-1">Split:</span>
                                    {groupMembers.map((m) => {
                                      const active = editSplitAmong.includes(m)
                                      return (
                                        <button
                                          key={m}
                                          type="button"
                                          onClick={() => toggleSplitMember(m, editSplitAmong, setEditSplitAmong)}
                                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${
                                            active
                                              ? 'bg-[#090A0C] text-white border-[#090A0C]'
                                              : 'bg-white text-neutral-500 border-neutral-200'
                                          }`}
                                        >
                                          {m}
                                        </button>
                                      )
                                    })}
                                  </div>
                                  <div className="flex justify-end space-x-2">
                                    <button
                                      onClick={() => setEditingExpenseId(null)}
                                      className="px-3 py-1 text-xs text-neutral-600 border border-neutral-200 rounded-full bg-white"
                                    >
                                      Cancel
                                    </button>
                                    <button
                                      onClick={() => handleUpdateExpense(exp._id)}
                                      className="px-3 py-1 text-xs text-white bg-[#090A0C] hover:bg-neutral-800 rounded-full flex items-center space-x-1"
                                    >
                                      <Check className="w-3.5 h-3.5" />
                                      <span>Save</span>
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <div className="flex items-center justify-between gap-2">
                                  <div className="min-w-0">
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      <p className="text-sm font-semibold text-[#090A0C] truncate">{exp.description}</p>
                                      {exp.isSettlement && (
                                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                                          Paid
                                        </span>
                                      )}
                                      {customSplit && (
                                        <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-[#F4F5F7] text-neutral-700 border border-black/5">
                                          Split: {exp.splitAmong.join(', ')}
                                        </span>
                                      )}
                                    </div>
                                    <p className="text-xs text-neutral-500 flex items-center space-x-1 mt-0.5">
                                      <span>
                                        Paid by <strong className="font-semibold text-neutral-700">{exp.paidBy}</strong>
                                      </span>
                                      <span>•</span>
                                      <span className="flex items-center gap-0.5 text-neutral-400">
                                        <Calendar className="w-3 h-3" />
                                        {formattedDate}
                                      </span>
                                    </p>
                                  </div>

                                  <div className="flex items-center space-x-1.5 shrink-0">
                                    <span className="text-sm font-bold text-[#090A0C] font-mono mr-1">
                                      ₹{formatMoney(exp.amount)}
                                    </span>
                                    {!exp.isSettlement && (
                                      <button
                                        onClick={() => {
                                          setEditingExpenseId(exp._id)
                                          setEditDesc(exp.description)
                                          setEditAmount(exp.amount)
                                          setEditPaidBy(exp.paidBy)
                                          setEditSplitAmong(
                                            Array.isArray(exp.splitAmong) && exp.splitAmong.length > 0
                                              ? exp.splitAmong
                                              : groupMembers
                                          )
                                        }}
                                        title="Edit Expense"
                                        className="text-neutral-400 hover:text-[#090A0C] p-1"
                                      >
                                        <Pencil className="w-3.5 h-3.5" />
                                      </button>
                                    )}
                                    <button
                                      onClick={() => handleDeleteExpense(exp._id)}
                                      title={exp.isSettlement ? 'Undo Settlement' : 'Delete Expense'}
                                      className="text-neutral-400 hover:text-rose-600 p-1"
                                    >
                                      <Trash2 className="w-4 h-4" />
                                    </button>
                                  </div>
                                </div>
                              )}
                            </motion.div>
                          )
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
    </MotionConfig>
  )
}
