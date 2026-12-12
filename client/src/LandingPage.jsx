import React, { useState, useRef } from 'react'
import {
  motion,
  AnimatePresence,
  useScroll,
  useTransform,
  useSpring,
  useMotionValue,
  useMotionTemplate,
} from 'framer-motion'
import {
  Wallet,
  ArrowRight,
  Check,
  CheckCircle2,
  ShieldCheck,
  HandCoins,
  SlidersHorizontal,
  Users,
  Copy,
  RotateCcw,
  Sparkles,
  Lock
} from 'lucide-react'
import { SILK_EASE, SILK_SPRING, SCROLL_SPRING, silkReveal, silkList, silkItem } from './motion'

const SCENARIO_MODES = {
  trip: {
    label: 'Trip',
    groupName: 'Goa Weekend',
    members: ['Aman', 'Riya', 'Karan'],
    expenses: [
      { title: 'Beach Shack Dinner', by: 'Aman', amount: 900 },
      { title: 'Scooter & Snacks', by: 'Riya', amount: 300 },
    ],
  },
  flat: {
    label: 'Flatmates',
    groupName: 'Flat 402',
    members: ['Neha', 'Dev', 'Kabir'],
    expenses: [
      { title: 'Wi-Fi & Electricity', by: 'Neha', amount: 2400 },
      { title: 'Groceries', by: 'Dev', amount: 600 },
    ],
  },
}

const FEATURE_TABS = [
  {
    id: 'settle',
    title: 'Smart Settle-Up',
    subtitle: 'Cuts messy group debts down to at most N − 1 clean transfers.',
  },
  {
    id: 'balances',
    title: 'Live Group Balances',
    subtitle: 'See who paid, who is owed, and everyone’s exact share at a glance.',
  },
  {
    id: 'custom',
    title: 'Custom Expense Splits',
    subtitle: 'Exclude anyone who skipped dinner or split equally across all.',
  },
  {
    id: 'privacy',
    title: 'Private by Account',
    subtitle: 'JWT-authenticated groups keep your data isolated from everyone else.',
  },
]

const fmt = (n) => {
  const num = Math.round((Number(n) + Number.EPSILON) * 100) / 100
  return Number.isInteger(num) ? num.toLocaleString() : num.toFixed(2)
}

export default function LandingPage({ onOpenAuth }) {
  const [floatingMode, setFloatingMode] = useState('trip')
  const [confirmDemoPaid, setConfirmDemoPaid] = useState(false)
  const [activeFeature, setActiveFeature] = useState('settle')
  const [sliderTotal, setSliderTotal] = useState(1200)
  const [customIncluded, setCustomIncluded] = useState(['Aman', 'Riya'])
  const [copiedDemo, setCopiedDemo] = useState(false)

  // Cursor-following emerald spotlight inside hero
  const mouseX = useMotionValue(280)
  const mouseY = useMotionValue(160)
  const spotX = useSpring(mouseX, { stiffness: 120, damping: 28 })
  const spotY = useSpring(mouseY, { stiffness: 120, damping: 28 })
  const spotlightBg = useMotionTemplate`radial-gradient(520px circle at ${spotX}px ${spotY}px, rgba(16, 185, 129, 0.16), transparent 70%)`

  const handleHeroMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect()
    mouseX.set(e.clientX - rect.left)
    mouseY.set(e.clientY - rect.top)
  }

  // Smooth spring-damped scroll progress & parallax
  const heroRef = useRef(null)
  const settleRef = useRef(null)
  const cardsRef = useRef(null)

  const { scrollYProgress } = useScroll()
  const scaleX = useSpring(scrollYProgress, SCROLL_SPRING)

  const { scrollYProgress: rawHeroScroll } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  })
  const heroScroll = useSpring(rawHeroScroll, SCROLL_SPRING)
  const mockupY = useTransform(heroScroll, [0, 1], [0, -56])
  const mockupScale = useTransform(heroScroll, [0, 1], [1, 0.94])
  const mockupOpacity = useTransform(heroScroll, [0, 0.9], [1, 0.72])

  const { scrollYProgress: rawSettleScroll } = useScroll({
    target: settleRef,
    offset: ['start end', 'end start'],
  })
  const settleScroll = useSpring(rawSettleScroll, SCROLL_SPRING)
  const settleCardY = useTransform(settleScroll, [0, 0.5, 1], [28, 0, -24])

  const { scrollYProgress: rawBentoScroll } = useScroll({
    target: cardsRef,
    offset: ['start end', 'end start'],
  })
  const bentoScroll = useSpring(rawBentoScroll, SCROLL_SPRING)
  const cardLeftRotate = useTransform(bentoScroll, [0, 0.5, 1], [-11, -5, -2])
  const cardRightRotate = useTransform(bentoScroll, [0, 0.5, 1], [9, 4, 1])
  const cardFloatY = useTransform(bentoScroll, [0, 1], [22, -16])

  const scenario = SCENARIO_MODES[floatingMode]
  const scenarioTotal = scenario.expenses.reduce((s, e) => s + e.amount, 0)
  const scenarioShare = Math.round(scenarioTotal / scenario.members.length)

  const simPaid1 = Math.round(sliderTotal * 0.75)
  const simPaid2 = sliderTotal - simPaid1
  const simShare = Math.round((sliderTotal / 3) * 100) / 100
  const simOwe3 = Math.round((simShare - 0) * 100) / 100
  const simOwe2 = Math.round((simShare - simPaid2) * 100) / 100

  const customBill = 900
  const customPerPerson = customIncluded.length > 0 ? customBill / customIncluded.length : 0

  const toggleCustomPerson = (name) => {
    if (customIncluded.includes(name)) {
      if (customIncluded.length <= 1) return
      setCustomIncluded(customIncluded.filter((n) => n !== name))
    } else {
      setCustomIncluded([...customIncluded, name])
    }
  }

  const handleCopyDemo = async () => {
    const text = `SplitEasy — Goa Weekend\nTotal: ₹1,200 | Share: ₹400/person\n• Karan pays Aman ₹400\n• Riya pays Aman ₹100`
    try {
      await navigator.clipboard.writeText(text)
      setCopiedDemo(true)
      setTimeout(() => setCopiedDemo(false), 1600)
    } catch {
      setCopiedDemo(false)
    }
  }

  const scrollToSection = (id) => {
    const el = document.getElementById(id)
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <div className="min-h-screen bg-white text-[#090A0C] overflow-x-clip">
      {/* Top Scroll Progress Bar */}
      <motion.div
        style={{ scaleX }}
        className="fixed top-0 left-0 right-0 h-[2.5px] bg-emerald-500 origin-left z-50 will-change-transform"
      />

      {/* Sticky Frosted-Glass Navbar */}
      <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-xl border-b border-black/5">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <nav className="hidden md:flex items-center space-x-6 text-xs font-medium text-neutral-600">
            <button
              type="button"
              onClick={() => scrollToSection('settle-stage')}
              className="hover:text-[#090A0C] transition-colors"
            >
              Settle Up
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('features')}
              className="hover:text-[#090A0C] transition-colors"
            >
              Features
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('how-it-works')}
              className="hover:text-[#090A0C] transition-colors"
            >
              How it works
            </button>
          </nav>

          <a href="#" className="flex items-center space-x-2">
            <div className="w-8 h-8 rounded-xl bg-[#090A0C] text-white flex items-center justify-center">
              <Wallet className="w-4 h-4 text-emerald-400" />
            </div>
            <span className="text-base font-extrabold tracking-tight uppercase">SplitEasy</span>
          </a>

          <div className="flex items-center space-x-2 sm:space-x-3">
            <button
              onClick={() => onOpenAuth('login')}
              className="px-3.5 py-2 rounded-full text-xs font-semibold text-neutral-700 hover:text-[#090A0C] hover:bg-neutral-100 transition-colors"
            >
              Log in
            </button>
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              transition={SILK_SPRING}
              onClick={() => onOpenAuth('register')}
              className="px-4 py-2 rounded-full text-xs font-semibold bg-[#090A0C] hover:bg-neutral-800 text-white shadow-xs"
            >
              Sign up
            </motion.button>
          </div>
        </div>
      </header>

      {/* Section 1: Obsidian Dark Hero + Smooth Scroll-Linked Dashboard Preview */}
      <section ref={heroRef} className="max-w-6xl mx-auto px-3 sm:px-6 pt-4 pb-12">
        <motion.div
          onMouseMove={handleHeroMove}
          initial={{ opacity: 0, y: 20, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.8, ease: SILK_EASE }}
          className="obsidian-glow rounded-[28px] sm:rounded-[36px] text-white px-5 sm:px-10 pt-12 sm:pt-16 pb-8 sm:pb-12 relative overflow-hidden border border-white/10"
        >
          {/* Interactive Cursor Spotlight */}
          <motion.div
            style={{ background: spotlightBg }}
            className="pointer-events-none absolute inset-0 z-0"
          />

          <div className="relative z-10 max-w-2xl mx-auto text-center">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: false, amount: 'some' }}
              transition={{ duration: 0.65, ease: SILK_EASE, delay: 0.06 }}
              className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/25 text-emerald-300 text-[11px] font-semibold mb-5"
            >
              <Sparkles className="w-3 h-3" />
              <span>Group expense splitter · Built for real life</span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 22 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: false, amount: 'some' }}
              transition={{ duration: 0.75, ease: SILK_EASE, delay: 0.12 }}
              className="text-3xl sm:text-5xl md:text-6xl font-bold tracking-tight leading-[1.08]"
            >
              Split every bill where your friends are
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: false, amount: 'some' }}
              transition={{ duration: 0.75, ease: SILK_EASE, delay: 0.18 }}
              className="mt-4 text-sm sm:text-base text-neutral-400 max-w-lg mx-auto leading-relaxed"
            >
              Create private groups for trips, hostels, and shared flats. Log expenses in seconds and settle every debt with minimum payments.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: false, amount: 'some' }}
              transition={{ duration: 0.75, ease: SILK_EASE, delay: 0.24 }}
              className="mt-7 flex flex-wrap items-center justify-center gap-3"
            >
              <motion.button
                whileHover={{ scale: 1.03, y: -2 }}
                whileTap={{ scale: 0.97 }}
                transition={SILK_SPRING}
                onClick={() => onOpenAuth('register')}
                className="px-6 py-3 rounded-full text-xs sm:text-sm font-semibold bg-white text-[#090A0C] hover:bg-emerald-50 flex items-center space-x-2"
              >
                <span>Open SplitEasy account</span>
                <ArrowRight className="w-4 h-4" />
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                transition={SILK_SPRING}
                type="button"
                onClick={() => scrollToSection('features')}
                className="px-6 py-3 rounded-full text-xs sm:text-sm font-semibold bg-white/10 hover:bg-white/15 text-white border border-white/15"
              >
                Explore live preview
              </motion.button>
            </motion.div>
          </div>

          {/* Embedded Translucent Dark Dashboard Mockup (Spring-smoothed scroll parallax) */}
          <motion.div
            style={{ y: mockupY, scale: mockupScale, opacity: mockupOpacity }}
            initial={{ opacity: 0, y: 36, scale: 0.95 }}
            whileInView={{ opacity: 1, y: 0, scale: 1 }}
            viewport={{ once: false, amount: 'some' }}
            transition={{ duration: 0.85, ease: SILK_EASE, delay: 0.28 }}
            className="relative z-10 mt-10 sm:mt-12 max-w-4xl mx-auto dark-glass-card rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-2xl will-change-transform"
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={floatingMode}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.3, ease: SILK_EASE }}
                className="grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch"
              >
                <div className="md:col-span-4 rounded-2xl bg-black/40 border border-white/10 p-4 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between text-xs text-neutral-400 mb-3">
                      <span className="font-semibold text-white">Active Group</span>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-semibold">
                        {scenario.members.length} members
                      </span>
                    </div>
                    <p className="text-lg font-bold text-white">{scenario.groupName}</p>
                    <div className="flex flex-wrap gap-1.5 mt-3">
                      {scenario.members.map((m) => (
                        <span
                          key={m}
                          className="text-[11px] px-2 py-0.5 rounded-lg bg-white/10 text-neutral-200 border border-white/10"
                        >
                          {m}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="mt-5 pt-3 border-t border-white/10 flex items-center justify-between text-xs">
                    <span className="text-neutral-400">Share / person</span>
                    <span className="font-mono font-bold text-emerald-400">₹{fmt(scenarioShare)}</span>
                  </div>
                </div>

                <div className="md:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="rounded-2xl bg-black/40 border border-white/10 p-4 flex flex-col justify-between">
                    <div className="flex items-center justify-between text-xs text-neutral-400">
                      <span>Total Group Spend</span>
                      <span className="text-emerald-400 font-semibold">Synced</span>
                    </div>
                    <div className="my-3">
                      <p className="text-3xl font-bold font-mono text-white">₹{fmt(scenarioTotal)}</p>
                      <p className="text-[11px] text-neutral-400 mt-1">
                        Across {scenario.expenses.length} logged bills
                      </p>
                    </div>
                    <div className="space-y-1.5">
                      {scenario.expenses.map((exp) => (
                        <div
                          key={exp.title}
                          className="flex items-center justify-between text-xs py-1.5 px-2.5 rounded-lg bg-white/5 border border-white/5"
                        >
                          <span className="text-neutral-300 truncate">{exp.title}</span>
                          <span className="font-mono text-white font-semibold ml-2">₹{fmt(exp.amount)}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-2xl bg-gradient-to-br from-emerald-500/20 to-black/40 border border-emerald-400/20 p-4 flex flex-col justify-between">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-emerald-300">Instant Settle Up</span>
                      <HandCoins className="w-4 h-4 text-emerald-400" />
                    </div>
                    <div className="space-y-2 my-3">
                      <div className="p-2.5 rounded-xl bg-black/50 border border-white/10 flex items-center justify-between text-xs">
                        <span className="text-neutral-200">
                          <strong>{scenario.members[2]}</strong> → <strong>{scenario.members[0]}</strong>
                        </span>
                        <span className="font-mono font-bold text-emerald-400">₹{fmt(scenarioShare)}</span>
                      </div>
                      <div className="p-2.5 rounded-xl bg-black/50 border border-white/10 flex items-center justify-between text-xs">
                        <span className="text-neutral-200">
                          <strong>{scenario.members[1]}</strong> → <strong>{scenario.members[0]}</strong>
                        </span>
                        <span className="font-mono font-bold text-emerald-400">
                          ₹{fmt(scenarioShare - scenario.expenses[1].amount)}
                        </span>
                      </div>
                    </div>
                    <span className="text-[11px] text-neutral-400">
                      Max {scenario.members.length - 1} transfers to reach zero debt
                    </span>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </motion.div>
        </motion.div>
      </section>

      {/* Section 2: Light "Daily Splits" + Silky Scroll-Gliding "Settle Payment" Stage */}
      <section ref={settleRef} id="settle-stage" className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-20">
        <motion.div
          variants={silkReveal}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: false, amount: 0.14 }}
          className="text-center max-w-2xl mx-auto mb-12"
        >
          <span className="inline-block px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold mb-3">
            Zero-friction settling
          </span>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#090A0C]">
            Efficiency at its best: SplitEasy’s settle-up engine
          </h2>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <motion.div
            variants={silkReveal}
            custom={0.05}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: false, amount: 0.14 }}
            className="lg:col-span-5 space-y-4"
          >
            <span className="inline-block px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-semibold">
              Minimum payments
            </span>
            <h3 className="text-2xl sm:text-3xl font-bold tracking-tight leading-snug">
              Clear answers: who pays whom, and exactly how much
            </h3>
            <p className="text-sm text-neutral-600 leading-relaxed">
              Instead of friends paying five people back and forth, SplitEasy pairs the highest debtor with the highest creditor—and lets you mark each payment settled in one tap.
            </p>
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              transition={SILK_SPRING}
              onClick={() => onOpenAuth('register')}
              className="px-5 py-2.5 rounded-full text-xs font-semibold bg-[#090A0C] text-white hover:bg-neutral-800 inline-flex items-center space-x-2"
            >
              <span>Try it with your group</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </motion.button>
          </motion.div>

          {/* Cool-gray stage with smooth parallax floating white card */}
          <motion.div
            variants={silkReveal}
            custom={0.12}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: false, amount: 0.14 }}
            className="lg:col-span-7 bg-[#F4F5F7] rounded-[28px] p-6 sm:p-10 flex items-center justify-center min-h-[320px]"
          >
            <motion.div
              style={{ y: settleCardY }}
              className="w-full max-w-sm bg-white rounded-3xl p-6 shadow-xl shadow-black/5 border border-black/5 will-change-transform"
            >
              <AnimatePresence mode="wait">
                {!confirmDemoPaid ? (
                  <motion.div
                    key="unpaid"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.35, ease: SILK_EASE }}
                  >
                    <div className="flex items-center justify-between text-xs text-neutral-500 mb-4">
                      <span className="font-semibold text-[#090A0C]">Settle Payment</span>
                      <span className="px-2 py-0.5 rounded-full bg-neutral-100 text-neutral-600 font-medium">
                        Goa Trip
                      </span>
                    </div>

                    <div className="p-4 rounded-2xl bg-[#F4F5F7] mb-4">
                      <p className="text-[11px] uppercase tracking-wider text-neutral-500 font-semibold">
                        Amount to transfer
                      </p>
                      <p className="text-3xl font-extrabold font-mono text-[#090A0C] mt-1">₹400.00</p>
                      <p className="text-xs text-neutral-500 mt-1">Remaining debt after: ₹0.00</p>
                    </div>

                    <div className="flex items-center justify-between p-3 rounded-2xl border border-neutral-200 mb-5">
                      <div className="flex items-center space-x-2.5">
                        <div className="w-8 h-8 rounded-full bg-rose-100 text-rose-800 font-bold text-xs flex items-center justify-center">
                          KA
                        </div>
                        <div className="text-xs">
                          <p className="font-bold text-[#090A0C]">Karan → Aman</p>
                          <p className="text-neutral-500">1-tap settle up</p>
                        </div>
                      </div>
                      <ArrowRight className="w-4 h-4 text-neutral-400" />
                    </div>

                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.97 }}
                      transition={SILK_SPRING}
                      type="button"
                      onClick={() => setConfirmDemoPaid(true)}
                      className="w-full py-3 rounded-full bg-[#090A0C] hover:bg-neutral-800 text-white text-xs font-semibold"
                    >
                      Mark as paid
                    </motion.button>
                  </motion.div>
                ) : (
                  <motion.div
                    key="paid"
                    initial={{ opacity: 0, scale: 0.94 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.94 }}
                    transition={{ duration: 0.4, ease: SILK_EASE }}
                    className="text-center py-6"
                  >
                    <motion.div
                      initial={{ scale: 0.5, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ ...SILK_SPRING, delay: 0.05 }}
                      className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto mb-3"
                    >
                      <CheckCircle2 className="w-6 h-6" />
                    </motion.div>
                    <h4 className="text-base font-bold text-[#090A0C]">Payment Recorded!</h4>
                    <p className="text-xs text-neutral-500 mt-1">
                      Karan’s balance is now <span className="font-mono font-bold text-emerald-700">₹0.00</span>
                    </p>
                    <button
                      type="button"
                      onClick={() => setConfirmDemoPaid(false)}
                      className="mt-5 inline-flex items-center space-x-1.5 px-4 py-2 rounded-full bg-[#F4F5F7] hover:bg-neutral-200 text-xs font-semibold text-neutral-700 transition-colors"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Replay preview</span>
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Section 3: Vertical Tabbed Feature Stage */}
      <section id="features" className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <motion.div
            variants={silkReveal}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: false, amount: 0.14 }}
            className="lg:col-span-5 flex flex-col justify-center space-y-2"
          >
            {FEATURE_TABS.map((tab) => {
              const active = activeFeature === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveFeature(tab.id)}
                  className={`relative text-left p-4 rounded-2xl transition-colors ${
                    active ? 'text-[#090A0C]' : 'text-neutral-500 hover:text-neutral-800 hover:bg-neutral-50'
                  }`}
                >
                  {active && (
                    <motion.div
                      layoutId="activeFeatureBg"
                      transition={SILK_SPRING}
                      className="absolute inset-0 rounded-2xl bg-[#F4F5F7] border border-black/5 -z-10"
                    />
                  )}
                  <p className="text-sm sm:text-base font-bold">{tab.title}</p>
                  <p className="text-xs text-neutral-500 mt-1 leading-relaxed">{tab.subtitle}</p>
                </button>
              )
            })}
          </motion.div>

          <motion.div
            variants={silkReveal}
            custom={0.1}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: false, amount: 0.14 }}
            className="lg:col-span-7 bg-[#F4F5F7] rounded-[28px] p-6 sm:p-8 flex flex-col justify-between min-h-[360px]"
          >
            <AnimatePresence mode="wait">
              {activeFeature === 'settle' && (
                <motion.div
                  key="tab-settle"
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -14 }}
                  transition={{ duration: 0.38, ease: SILK_EASE }}
                  className="bg-white rounded-3xl p-5 sm:p-6 shadow-sm border border-black/5 space-y-4 my-auto"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-neutral-400">
                      Interactive Calculator
                    </span>
                    <span className="text-xs font-mono font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full">
                      ₹{fmt(simShare)} / person
                    </span>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-[#F4F5F7]">
                    <div className="flex items-center justify-between text-xs mb-2">
                      <span className="font-medium text-neutral-600">Slide dinner total</span>
                      <span className="font-mono font-extrabold text-base">₹{fmt(sliderTotal)}</span>
                    </div>
                    <input
                      type="range"
                      min="600"
                      max="6000"
                      step="300"
                      value={sliderTotal}
                      onChange={(e) => setSliderTotal(Number(e.target.value))}
                      className="w-full accent-[#090A0C] cursor-pointer"
                    />
                    <div className="flex justify-between text-[11px] font-mono text-neutral-500 mt-1">
                      <span>Aman paid ₹{fmt(simPaid1)}</span>
                      <span>Riya paid ₹{fmt(simPaid2)}</span>
                      <span>Karan ₹0</span>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="p-3 rounded-xl border border-neutral-200 flex items-center justify-between text-xs">
                      <span>
                        <strong>Karan</strong> pays <strong>Aman</strong>
                      </span>
                      <span className="font-mono font-bold text-[#090A0C]">₹{fmt(simOwe3)}</span>
                    </div>
                    {simOwe2 > 0.01 && (
                      <div className="p-3 rounded-xl border border-neutral-200 flex items-center justify-between text-xs">
                        <span>
                          <strong>Riya</strong> pays <strong>Aman</strong>
                        </span>
                        <span className="font-mono font-bold text-[#090A0C]">₹{fmt(simOwe2)}</span>
                      </div>
                    )}
                  </div>
                </motion.div>
              )}

              {activeFeature === 'balances' && (
                <motion.div
                  key="tab-balances"
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -14 }}
                  transition={{ duration: 0.38, ease: SILK_EASE }}
                  className="my-auto space-y-3"
                >
                  {[
                    { name: 'Aman', paid: 900, share: 400, net: '+₹500', pct: 100, tone: 'emerald' },
                    { name: 'Riya', paid: 300, share: 400, net: '-₹100', pct: 33, tone: 'rose' },
                    { name: 'Karan', paid: 0, share: 400, net: '-₹400', pct: 4, tone: 'rose' },
                  ].map((item, i) => (
                    <motion.div
                      key={item.name}
                      initial={{ opacity: 0, x: -12 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.45, ease: SILK_EASE, delay: i * 0.06 }}
                      className="bg-white rounded-2xl p-4 shadow-xs border border-black/5 flex items-center justify-between gap-4"
                    >
                      <div className="flex-1">
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="text-sm font-bold">{item.name}</span>
                          <span className="text-xs text-neutral-500 font-mono">
                            Paid ₹{item.paid} · Share ₹{item.share}
                          </span>
                        </div>
                        <div className="w-full h-2 rounded-full bg-neutral-100 overflow-hidden">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${item.pct}%` }}
                            transition={{ duration: 0.65, ease: SILK_EASE, delay: 0.1 + i * 0.08 }}
                            className={`h-full rounded-full ${
                              item.tone === 'emerald' ? 'bg-emerald-500' : 'bg-rose-400'
                            }`}
                          />
                        </div>
                      </div>
                      <span
                        className={`font-mono text-sm font-bold px-2.5 py-1 rounded-xl ${
                          item.tone === 'emerald'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {item.net}
                      </span>
                    </motion.div>
                  ))}
                </motion.div>
              )}

              {activeFeature === 'custom' && (
                <motion.div
                  key="tab-custom"
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -14 }}
                  transition={{ duration: 0.38, ease: SILK_EASE }}
                  className="bg-white rounded-3xl p-6 shadow-sm border border-black/5 my-auto space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-bold">Pizza Night · ₹900</p>
                      <p className="text-xs text-neutral-500">Click members to include or exclude</p>
                    </div>
                    <SlidersHorizontal className="w-4 h-4 text-neutral-400" />
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {['Aman', 'Riya', 'Karan'].map((person) => {
                      const active = customIncluded.includes(person)
                      return (
                        <motion.button
                          key={person}
                          whileTap={{ scale: 0.94 }}
                          transition={SILK_SPRING}
                          type="button"
                          onClick={() => toggleCustomPerson(person)}
                          className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                            active
                              ? 'bg-[#090A0C] text-white border-[#090A0C]'
                              : 'bg-[#F4F5F7] text-neutral-500 border-neutral-200'
                          }`}
                        >
                          {active ? '✓ ' : '+ '}
                          {person}
                        </motion.button>
                      )
                    })}
                  </div>

                  <div className="p-4 rounded-2xl bg-[#F4F5F7] flex items-center justify-between text-xs">
                    <span className="text-neutral-600">
                      Split across <strong>{customIncluded.length}</strong>{' '}
                      {customIncluded.length === 1 ? 'person' : 'people'}
                    </span>
                    <span className="font-mono font-extrabold text-base text-emerald-700">
                      ₹{fmt(customPerPerson)} each
                    </span>
                  </div>
                </motion.div>
              )}

              {activeFeature === 'privacy' && (
                <motion.div
                  key="tab-privacy"
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -14 }}
                  transition={{ duration: 0.38, ease: SILK_EASE }}
                  className="bg-white rounded-3xl p-6 shadow-sm border border-black/5 my-auto space-y-3"
                >
                  <div className="flex items-center space-x-2.5">
                    <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
                      <Lock className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-sm font-bold">Owner-Scoped API & JWT Auth</p>
                      <p className="text-xs text-neutral-500">Protected Express middleware + MongoDB Atlas</p>
                    </div>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-[#090A0C] text-white font-mono text-xs space-y-1.5">
                    <p className="text-emerald-400">✓ bcryptjs hashed passwords (never returned)</p>
                    <p className="text-neutral-300">✓ 401 on missing or expired Bearer token</p>
                    <p className="text-neutral-300">✓ 404 when accessing another user’s group</p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <p className="text-xs text-neutral-500 mt-4">
              Every calculation runs on our pure tested settle-up engine and syncs with MongoDB Atlas.
            </p>
          </motion.div>
        </div>
      </section>

      {/* Section 4: Dual Bento Cards with Spring-Smoothed Scroll Fanning */}
      <section ref={cardsRef} className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
        <motion.div
          variants={silkReveal}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: false, amount: 0.14 }}
          className="text-center max-w-xl mx-auto mb-10"
        >
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">
            Track, split, and settle your money, all in one place.
          </h2>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <motion.div
            variants={silkReveal}
            custom={0.04}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: false, amount: 0.14 }}
            whileHover={{ y: -5 }}
            transition={SILK_SPRING}
            className="bg-[#F4F5F7] rounded-[28px] p-6 sm:p-8 flex flex-col justify-between overflow-hidden min-h-[340px]"
          >
            <div>
              <h3 className="text-xl font-bold">Private group spaces</h3>
              <p className="text-xs sm:text-sm text-neutral-600 mt-1.5 max-w-xs">
                Keep Goa trips, flatmate rent, and weekend dinners cleanly separated under your own login.
              </p>
              <button
                onClick={() => onOpenAuth('register')}
                className="mt-4 px-4 py-2 rounded-full text-xs font-semibold bg-white border border-black/10 hover:bg-neutral-100 transition-colors"
              >
                Create a group
              </button>
            </div>

            <div className="relative h-44 mt-6 flex items-end justify-center">
              <motion.div
                style={{ rotate: cardLeftRotate, y: cardFloatY }}
                className="w-56 h-36 rounded-2xl bg-[#090A0C] text-white p-4 shadow-xl -translate-x-5 translate-y-2 border border-white/10 flex flex-col justify-between will-change-transform"
              >
                <div className="flex justify-between items-center text-[10px] text-neutral-400">
                  <span className="font-bold text-white">SPLITEASY</span>
                  <span>3 members</span>
                </div>
                <div>
                  <p className="text-xs text-neutral-400">Goa Weekend</p>
                  <p className="text-base font-mono font-bold text-emerald-400">₹1,200</p>
                </div>
              </motion.div>

              <motion.div
                style={{ rotate: cardRightRotate, y: cardFloatY }}
                className="w-56 h-36 rounded-2xl bg-gradient-to-br from-emerald-200/80 to-emerald-50/90 backdrop-blur-md text-[#090A0C] p-4 shadow-lg translate-x-5 border border-emerald-300/60 flex flex-col justify-between will-change-transform"
              >
                <div className="flex justify-between items-center text-[10px] font-semibold text-emerald-900">
                  <span>FLAT 402</span>
                  <ShieldCheck className="w-3.5 h-3.5" />
                </div>
                <div>
                  <p className="text-xs text-emerald-900/70">Settled status</p>
                  <p className="text-base font-mono font-extrabold text-emerald-950">All Even</p>
                </div>
              </motion.div>
            </div>
          </motion.div>

          <motion.div
            variants={silkReveal}
            custom={0.12}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: false, amount: 0.14 }}
            whileHover={{ y: -5 }}
            transition={SILK_SPRING}
            className="bg-[#F4F5F7] rounded-[28px] p-6 sm:p-8 flex flex-col justify-between min-h-[340px]"
          >
            <div>
              <h3 className="text-xl font-bold">Shareable settle-up summary</h3>
              <p className="text-xs sm:text-sm text-neutral-600 mt-1.5 max-w-xs">
                Copy a clean breakdown of totals, equal shares, and exact transfers straight to your group chat.
              </p>
              <button
                type="button"
                onClick={handleCopyDemo}
                className="mt-4 px-4 py-2 rounded-full text-xs font-semibold bg-white border border-black/10 hover:bg-neutral-100 transition-colors inline-flex items-center space-x-1.5"
              >
                {copiedDemo ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedDemo ? 'Copied sample!' : 'Copy sample summary'}</span>
              </button>
            </div>

            <motion.div
              variants={silkReveal}
              custom={0.2}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: false, amount: 0.14 }}
              className="mt-6 bg-white rounded-2xl p-4 shadow-md border border-black/5 space-y-2 text-xs"
            >
              <div className="flex items-center justify-between pb-2 border-b border-neutral-100">
                <span className="font-bold text-[#090A0C]">Goa Weekend</span>
                <span className="font-mono text-neutral-500">₹400 / person</span>
              </div>
              <div className="flex items-center justify-between text-neutral-700">
                <span>Karan pays Aman</span>
                <span className="font-mono font-bold text-[#090A0C]">₹400</span>
              </div>
              <div className="flex items-center justify-between text-neutral-700">
                <span>Riya pays Aman</span>
                <span className="font-mono font-bold text-[#090A0C]">₹100</span>
              </div>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Section 5: Dark Glassmorphic How-It-Works with Staggered Silky Pop-Up */}
      <section id="how-it-works" className="max-w-6xl mx-auto px-3 sm:px-6 py-10">
        <motion.div
          variants={silkReveal}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: false, amount: 'some' }}
          className="obsidian-glow rounded-[28px] sm:rounded-[36px] text-white px-5 sm:px-10 py-12 sm:py-16 border border-white/10"
        >
          <div className="text-center max-w-xl mx-auto mb-10">
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">
              Three steps to zero group debt
            </h2>
            <p className="text-xs sm:text-sm text-neutral-400 mt-2">
              Simple enough for a Friday dinner, accurate enough for a month-long trip.
            </p>
          </div>

          <motion.div
            variants={silkList}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: false, amount: 0.14 }}
            className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-10"
          >
            {[
              {
                step: '01',
                title: 'Create your group',
                desc: 'Add 2 to 6 friends inside your private account.',
                icon: Users,
              },
              {
                step: '02',
                title: 'Log shared bills',
                desc: 'Enter amount, who paid, and optionally pick who shared.',
                icon: SlidersHorizontal,
              },
              {
                step: '03',
                title: 'Settle in one tap',
                desc: 'Follow the shortest payment list and mark transfers paid.',
                icon: HandCoins,
              },
            ].map((item) => {
              const Icon = item.icon
              return (
                <motion.div
                  key={item.step}
                  variants={silkItem}
                  whileHover={{ y: -4 }}
                  transition={SILK_SPRING}
                  className="dark-glass-card rounded-2xl p-5"
                >
                  <div className="flex items-center justify-between mb-4">
                    <span className="font-mono text-xs text-emerald-400 font-bold">{item.step}</span>
                    <Icon className="w-4 h-4 text-neutral-300" />
                  </div>
                  <h3 className="text-base font-bold">{item.title}</h3>
                  <p className="text-xs text-neutral-400 mt-1.5 leading-relaxed">{item.desc}</p>
                </motion.div>
              )
            })}
          </motion.div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              transition={SILK_SPRING}
              onClick={() => onOpenAuth('register')}
              className="px-6 py-3 rounded-full text-xs sm:text-sm font-semibold bg-white text-[#090A0C] hover:bg-emerald-50"
            >
              Get Started Free
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              transition={SILK_SPRING}
              onClick={() => onOpenAuth('login')}
              className="px-6 py-3 rounded-full text-xs sm:text-sm font-semibold bg-white/10 hover:bg-white/15 text-white border border-white/15"
            >
              Log In to Account
            </motion.button>
          </div>
        </motion.div>
      </section>

      {/* Minimalist Footer */}
      <footer className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 pb-16 flex flex-col sm:flex-row items-start sm:items-end justify-between gap-6">
        <div>
          <p className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#090A0C]">SplitEasy</p>
          <p className="text-xs text-neutral-500 mt-1">Smart shared expense tracker · MERN Stack</p>
        </div>

        <div className="flex flex-wrap gap-6 text-xs font-medium text-neutral-600">
          <button type="button" onClick={() => scrollToSection('settle-stage')} className="hover:text-[#090A0C]">
            Settle Up
          </button>
          <button type="button" onClick={() => scrollToSection('features')} className="hover:text-[#090A0C]">
            Features
          </button>
          <button onClick={() => onOpenAuth('login')} className="hover:text-[#090A0C]">
            Log in
          </button>
          <button onClick={() => onOpenAuth('register')} className="hover:text-[#090A0C]">
            Sign up
          </button>
        </div>
      </footer>

      {/* Persistent Bottom-Right Floating Context Toggle */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.65, ease: SILK_EASE, delay: 0.45 }}
        className="fixed bottom-4 right-4 z-40 bg-white/90 backdrop-blur-lg border border-black/10 shadow-lg rounded-full p-1 flex items-center text-[11px] font-semibold"
      >
        {Object.entries(SCENARIO_MODES).map(([key, item]) => (
          <button
            key={key}
            type="button"
            onClick={() => setFloatingMode(key)}
            className={`relative px-3 py-1 rounded-full transition-colors ${
              floatingMode === key ? 'text-white' : 'text-neutral-600 hover:text-[#090A0C]'
            }`}
          >
            {floatingMode === key && (
              <motion.span
                layoutId="floatingModePill"
                transition={SILK_SPRING}
                className="absolute inset-0 rounded-full bg-[#090A0C] -z-10"
              />
            )}
            {item.label}
          </button>
        ))}
      </motion.div>
    </div>
  )
}
