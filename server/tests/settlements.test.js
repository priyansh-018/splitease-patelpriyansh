const test = require('node:test')
const assert = require('node:assert/strict')
const { calculateSettlements, round2 } = require('../utils/settlements')

function assertBalancesSettleToZero(balances, payments) {
  const after = Object.fromEntries(balances.map((b) => [b.name, b.balance]))
  for (const p of payments) {
    after[p.from] = round2(after[p.from] + p.amount)
    after[p.to] = round2(after[p.to] - p.amount)
  }
  for (const [name, remaining] of Object.entries(after)) {
    assert.ok(
      Math.abs(remaining) < 0.01,
      `Expected ${name} balance to settle to 0, got ${remaining}`
    )
  }
}

test('Case 1: Three people (Aman 900, Riya 300, Karan 0)', () => {
  const members = ['Aman', 'Riya', 'Karan']
  const expenses = [
    { description: 'Dinner', amount: 900, paidBy: 'Aman' },
    { description: 'Snacks', amount: 300, paidBy: 'Riya' },
  ]

  const result = calculateSettlements(members, expenses)

  assert.equal(result.total, 1200)
  assert.equal(result.sharePerPerson, 400)
  assert.deepEqual(result.payments, [
    { from: 'Karan', to: 'Aman', amount: 400 },
    { from: 'Riya', to: 'Aman', amount: 100 },
  ])
  assertBalancesSettleToZero(result.balances, result.payments)
})

test('Case 2: Four people (A 1000, B 600, C 0, D 0)', () => {
  const members = ['A', 'B', 'C', 'D']
  const expenses = [
    { description: 'Hotel', amount: 1000, paidBy: 'A' },
    { description: 'Food', amount: 600, paidBy: 'B' },
  ]

  const result = calculateSettlements(members, expenses)

  assert.equal(result.total, 1600)
  assert.equal(result.sharePerPerson, 400)
  assert.equal(result.payments.length, 3)
  assertBalancesSettleToZero(result.balances, result.payments)
})

test('Case 3: Already even (everyone paid the same amount)', () => {
  const members = ['Aman', 'Riya', 'Karan']
  const expenses = [
    { description: 'Coffee', amount: 300, paidBy: 'Aman' },
    { description: 'Tea', amount: 300, paidBy: 'Riya' },
    { description: 'Juice', amount: 300, paidBy: 'Karan' },
  ]

  const result = calculateSettlements(members, expenses)

  assert.equal(result.total, 900)
  assert.equal(result.sharePerPerson, 300)
  assert.deepEqual(result.payments, [])
  assertBalancesSettleToZero(result.balances, result.payments)
})

test('Case 4: No expenses added yet', () => {
  const members = ['Aman', 'Riya', 'Karan']
  const result = calculateSettlements(members, [])

  assert.equal(result.total, 0)
  assert.equal(result.sharePerPerson, 0)
  assert.deepEqual(result.payments, [])
  assert.deepEqual(
    result.balances.map((b) => b.balance),
    [0, 0, 0]
  )
})

test('Bonus: Unequal splitAmong and floating point rounding (100 / 3)', () => {
  const members = ['Aman', 'Riya', 'Karan']
  const expenses = [
    { description: 'Cab (Aman & Riya only)', amount: 200, paidBy: 'Aman', splitAmong: ['Aman', 'Riya'] },
    { description: 'Snacks (all 3)', amount: 100, paidBy: 'Karan' },
  ]

  const result = calculateSettlements(members, expenses)
  // Aman paid 200, share = 100 + 33.33 = 133.33 -> +66.67
  // Riya paid 0, share = 100 + 33.33 = 133.33 -> -133.33
  // Karan paid 100, share = 33.33 -> +66.67
  assert.equal(result.total, 300)
  assert.ok(result.payments.length <= 2)
  for (const p of result.payments) {
    assert.ok(p.amount >= 0.01)
    assert.equal(p.amount, round2(p.amount))
  }
})
