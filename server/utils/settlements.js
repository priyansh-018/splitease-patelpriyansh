function round2(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100
}

/**
 * Pure function that computes group totals, per-member balances,
 * and minimum settle-up payments.
 *
 * @param {string[]} members
 * @param {Array<{ amount: number, paidBy: string, splitAmong?: string[], isSettlement?: boolean }>} expenses
 */
function calculateSettlements(members = [], expenses = []) {
  const cleanMembers = Array.isArray(members)
    ? members.map((m) => String(m || '').trim()).filter(Boolean)
    : []

  const memberSet = new Set(cleanMembers)
  const paidMap = {}
  const shareMap = {}

  for (const member of cleanMembers) {
    paidMap[member] = 0
    shareMap[member] = 0
  }

  let total = 0

  for (const exp of Array.isArray(expenses) ? expenses : []) {
    const amount = Number(exp?.amount || 0)
    if (!Number.isFinite(amount) || amount <= 0) continue

    if (!exp.isSettlement) {
      total += amount
    }

    if (exp.paidBy && memberSet.has(exp.paidBy)) {
      paidMap[exp.paidBy] += amount
    }

    const customParticipants = Array.isArray(exp.splitAmong)
      ? exp.splitAmong.filter((m) => memberSet.has(m))
      : []

    const participants = customParticipants.length > 0 ? customParticipants : cleanMembers
    if (participants.length === 0) continue

    const eachShare = amount / participants.length
    for (const participant of participants) {
      shareMap[participant] += eachShare
    }
  }

  const roundedTotal = round2(total)
  const sharePerPerson = cleanMembers.length > 0 ? round2(roundedTotal / cleanMembers.length) : 0

  const balances = cleanMembers.map((name) => {
    const paid = round2(paidMap[name])
    const share = round2(shareMap[name])
    const rawBalance = round2(paid - share)
    const balance = Math.abs(rawBalance) < 0.01 ? 0 : rawBalance
    return { name, paid, share, balance }
  })

  // Working balances for greedy max-debtor / max-creditor matching
  const working = balances.map((b) => ({ name: b.name, balance: b.balance }))
  const payments = []
  const maxIterations = cleanMembers.length * 2 + 5

  for (let i = 0; i < maxIterations; i++) {
    let maxDebtor = null
    let maxCreditor = null

    for (const person of working) {
      if (person.balance <= -0.01 && (!maxDebtor || person.balance < maxDebtor.balance)) {
        maxDebtor = person
      }
      if (person.balance >= 0.01 && (!maxCreditor || person.balance > maxCreditor.balance)) {
        maxCreditor = person
      }
    }

    if (!maxDebtor || !maxCreditor) break

    const payAmount = round2(Math.min(Math.abs(maxDebtor.balance), maxCreditor.balance))
    if (payAmount < 0.01) break

    payments.push({
      from: maxDebtor.name,
      to: maxCreditor.name,
      amount: payAmount,
    })

    maxDebtor.balance = round2(maxDebtor.balance + payAmount)
    maxCreditor.balance = round2(maxCreditor.balance - payAmount)
  }

  return {
    total: roundedTotal,
    sharePerPerson,
    balances,
    payments,
  }
}

module.exports = { calculateSettlements, round2 }
