import React, { useState } from 'react'
import {
  Wallet,
  ArrowRight,
  Sparkles,
  ShieldCheck,
  HandCoins,
  SlidersHorizontal,
  LogIn,
  UserPlus
} from 'lucide-react'

const PRESETS = [
  {
    id: 'dinner',
    label: '🍕 Goa Dinner',
    payer1: 'Aman',
    payer2: 'Riya',
    third: 'Karan',
    baseTotal: 1200,
    ratio: 0.75,
  },
  {
    id: 'rent',
    label: '🏠 Flat Rent',
    payer1: 'Neha',
    payer2: 'Dev',
    third: 'Kabir',
    baseTotal: 4500,
    ratio: 0.8,
  },
  {
    id: 'cab',
    label: '🚕 Road Trip',
    payer1: 'Arjun',
    payer2: 'Sara',
    third: 'Meera',
    baseTotal: 2400,
    ratio: 0.65,
  },
]

export default function LandingPage({ onOpenAuth }) {
  const [presetId, setPresetId] = useState('dinner')
  const [billTotal, setBillTotal] = useState(1200)

  const preset = PRESETS.find((p) => p.id === presetId) || PRESETS[0]

  const selectPreset = (p) => {
    setPresetId(p.id)
    setBillTotal(p.baseTotal)
  }

  // Live math for the interactive 3-person simulator
  const paid1 = Math.round(billTotal * preset.ratio)
  const paid2 = billTotal - paid1
  const paid3 = 0
  const share = Math.round((billTotal / 3) * 100) / 100

  const owed1 = Math.round((paid1 - share) * 100) / 100
  const owed2 = Math.round((paid2 - share) * 100) / 100
  const owed3 = Math.round((paid3 - share) * 100) / 100

  // Compute exact live transfers to payer1 (since payer1 paid >= 65%)
  const transfers = []
  if (owed3 < -0.01) {
    transfers.push({ from: preset.third, to: preset.payer1, amount: Math.abs(owed3) })
  }
  if (owed2 < -0.01) {
    transfers.push({ from: preset.payer2, to: preset.payer1, amount: Math.abs(owed2) })
  } else if (owed2 > 0.01 && owed3 < -0.01) {
    // Edge case if payer2 also paid slightly above share
    const toPayer2 = Math.min(Math.abs(owed3), owed2)
    transfers.length = 0
    transfers.push({ from: preset.third, to: preset.payer1, amount: Math.round(owed1 * 100) / 100 })
    transfers.push({ from: preset.third, to: preset.payer2, amount: Math.round(toPayer2 * 100) / 100 })
  }

  const fmt = (n) => (Number.isInteger(n) ? n.toLocaleString() : n.toFixed(0))

  return (
    <div className="min-h-screen bg-warm-grid text-stone-900 flex flex-col">
      {/* Minimal Header */}
      <header className="border-b border-stone-200/80 bg-[#FAF8F5]/90 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-5xl mx-auto px-4 py-3.5 flex items-center justify-between">
          <div className="flex items-center space-x-2.5">
            <div className="w-9 h-9 rounded-xl bg-stone-900 text-white flex items-center justify-center shadow-xs">
              <Wallet className="w-4 h-4" />
            </div>
            <span className="text-xl font-bold tracking-tight text-stone-900">SplitEasy</span>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={() => onOpenAuth('login')}
              className="px-3.5 py-1.5 rounded-xl text-xs font-semibold text-stone-700 hover:bg-stone-200/60 transition-colors flex items-center space-x-1.5"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Log In</span>
            </button>
            <button
              onClick={() => onOpenAuth('register')}
              className="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-stone-900 hover:bg-stone-800 text-white transition-colors shadow-xs flex items-center space-x-1.5"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Get Started</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Hero + Interactive Live Simulator */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-10 sm:py-14 flex flex-col justify-center">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* Left Hero Copy */}
          <div className="lg:col-span-6 space-y-5 animate-fade-up">
            <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-white border border-stone-200 shadow-2xs text-xs font-semibold text-stone-700">
              <Sparkles className="w-3.5 h-3.5 text-amber-600" />
              <span>Zero awkward math · Minimum transfers</span>
            </div>

            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-stone-900 leading-[1.1]">
              Split bills,
              <br />
              <span className="text-stone-500">not friendships.</span>
            </h1>

            <p className="text-sm sm:text-base text-stone-600 max-w-md leading-relaxed">
              Create private groups for trips, roommates, or nights out. Track who paid what and settle every debt in the fewest taps.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                onClick={() => onOpenAuth('register')}
                className="px-5 py-3 rounded-xl text-sm font-semibold bg-stone-900 hover:bg-stone-800 text-white shadow-sm hover:-translate-y-0.5 transition-all flex items-center space-x-2"
              >
                <span>Create Free Account</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                onClick={() => onOpenAuth('login')}
                className="px-5 py-3 rounded-xl text-sm font-semibold bg-white hover:bg-stone-100 text-stone-800 border border-stone-200 transition-colors"
              >
                Log In
              </button>
            </div>
          </div>

          {/* Right: Interactive Live Settle-Up Simulator */}
          <div className="lg:col-span-6 animate-fade-up" style={{ animationDelay: '80ms' }}>
            <div className="p-5 sm:p-6 rounded-3xl border border-stone-200/90 bg-white shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <span className="text-xs font-bold uppercase tracking-wider text-stone-400">
                  Interactive Preview
                </span>
                <div className="flex gap-1 bg-stone-100 p-1 rounded-xl">
                  {PRESETS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => selectPreset(p)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all ${
                        presetId === p.id
                          ? 'bg-white text-stone-900 shadow-2xs'
                          : 'text-stone-500 hover:text-stone-800'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Live Bill Slider */}
              <div className="p-3.5 rounded-2xl bg-stone-50 border border-stone-200/80 mb-4">
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="font-medium text-stone-600">Drag group total</span>
                  <span className="text-base font-extrabold font-mono text-stone-900">
                    ₹{billTotal.toLocaleString()}
                  </span>
                </div>
                <input
                  type="range"
                  min="300"
                  max="6000"
                  step="150"
                  value={billTotal}
                  onChange={(e) => setBillTotal(Number(e.target.value))}
                  className="w-full accent-stone-900 cursor-pointer"
                />
                <div className="flex justify-between text-[11px] text-stone-400 mt-1 font-mono">
                  <span>{preset.payer1}: ₹{fmt(paid1)}</span>
                  <span>{preset.payer2}: ₹{fmt(paid2)}</span>
                  <span>{preset.third}: ₹0</span>
                </div>
              </div>

              {/* Instant Output: Transfers */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-stone-700">Instant Settle-Up Plan</span>
                  <span className="text-[11px] font-mono text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                    ₹{fmt(share)} / person
                  </span>
                </div>

                {transfers.map((t, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-xl border border-stone-200 bg-white flex items-center justify-between transition-all"
                  >
                    <div className="flex items-center space-x-2 text-xs">
                      <span className="font-bold px-2 py-0.5 rounded-md bg-rose-50 text-rose-800 border border-rose-200">
                        {t.from}
                      </span>
                      <span className="text-stone-400 text-[11px]">pays</span>
                      <ArrowRight className="w-3.5 h-3.5 text-stone-400" />
                      <span className="font-bold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200">
                        {t.to}
                      </span>
                    </div>
                    <span className="text-sm font-extrabold font-mono text-stone-900">
                      ₹{fmt(t.amount)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Compact 3-Card Bento Strip */}
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-10 sm:mt-12 animate-fade-up" style={{ animationDelay: '160ms' }}>
          <div className="p-4 rounded-2xl border border-stone-200/90 bg-white shadow-2xs hover:-translate-y-0.5 transition-transform">
            <div className="w-9 h-9 rounded-xl bg-stone-100 text-stone-800 flex items-center justify-center mb-3">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-bold text-stone-900">Private Groups</h3>
            <p className="text-xs text-stone-500 mt-1 leading-relaxed">
              Your trips and flat expenses stay isolated under your own JWT-protected account.
            </p>
          </div>

          <div className="p-4 rounded-2xl border border-stone-200/90 bg-white shadow-2xs hover:-translate-y-0.5 transition-transform">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center mb-3">
              <HandCoins className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-bold text-stone-900">Minimum Transfers</h3>
            <p className="text-xs text-stone-500 mt-1 leading-relaxed">
              Automatically simplifies balances into at most N − 1 clear payments and lets you mark them paid.
            </p>
          </div>

          <div className="p-4 rounded-2xl border border-stone-200/90 bg-white shadow-2xs hover:-translate-y-0.5 transition-transform">
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center mb-3">
              <SlidersHorizontal className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-bold text-stone-900">Custom Splits</h3>
            <p className="text-xs text-stone-500 mt-1 leading-relaxed">
              Split equally across everyone or pick exactly which friends shared each bill.
            </p>
          </div>
        </section>
      </main>
    </div>
  )
}
