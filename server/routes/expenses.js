const express = require('express')
const mongoose = require('mongoose')
const Expense = require('../models/Expense')
const Group = require('../models/Group')
const auth = require('../middleware/auth')

const router = express.Router({ mergeParams: true })
router.use(auth)

async function findOwnedGroup(groupId, userId) {
  if (!mongoose.Types.ObjectId.isValid(groupId)) return null
  return Group.findOne({ _id: groupId, owner: userId })
}

function findMatchingMember(members, paidBy) {
  const target = String(paidBy || '').trim().toLowerCase()
  return members.find((m) => m.toLowerCase() === target) || null
}

function validateSplitAmong(groupMembers, splitAmong) {
  if (splitAmong === undefined || splitAmong === null) {
    return { splitAmong: [] }
  }
  if (!Array.isArray(splitAmong)) {
    return { error: 'splitAmong must be an array of group member names.' }
  }
  if (splitAmong.length === 0) {
    return { splitAmong: [] }
  }

  const matched = []
  const seen = new Set()
  for (const item of splitAmong) {
    const member = findMatchingMember(groupMembers, item)
    if (!member) {
      return { error: `"${String(item || '').trim()}" is not a member of this group.` }
    }
    if (!seen.has(member)) {
      seen.add(member)
      matched.push(member)
    }
  }
  return { splitAmong: matched }
}

// GET /api/groups/:id/expenses - List a group's expenses, newest first
router.get('/', async (req, res) => {
  try {
    const group = await findOwnedGroup(req.params.id, req.user.id)
    if (!group) {
      return res.status(404).json({ error: 'Group not found.' })
    }

    const expenses = await Expense.find({ group: group._id }).sort({ date: -1, createdAt: -1 })
    res.status(200).json(expenses)
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch expenses.' })
  }
})

// POST /api/groups/:id/expenses - Add an expense to a group
router.post('/', async (req, res) => {
  try {
    const group = await findOwnedGroup(req.params.id, req.user.id)
    if (!group) {
      return res.status(404).json({ error: 'Group not found.' })
    }

    const { description, amount, paidBy, splitAmong, date } = req.body

    if (!description || !String(description).trim()) {
      return res.status(400).json({ error: 'Description is required.' })
    }

    const parsedAmount = Number(amount)
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      return res.status(400).json({ error: 'Amount must be a number greater than 0.' })
    }

    if (!paidBy || !String(paidBy).trim()) {
      return res.status(400).json({ error: 'PaidBy is required.' })
    }

    const matchedMember = findMatchingMember(group.members, paidBy)
    if (!matchedMember) {
      return res.status(400).json({
        error: `"${String(paidBy).trim()}" is not a member of "${group.name}".`,
      })
    }

    const splitResult = validateSplitAmong(group.members, splitAmong)
    if (splitResult.error) {
      return res.status(400).json({ error: splitResult.error })
    }

    const expense = await Expense.create({
      group: group._id,
      description: String(description).trim(),
      amount: parsedAmount,
      paidBy: matchedMember,
      splitAmong: splitResult.splitAmong,
      date: date ? new Date(date) : new Date(),
    })

    res.status(201).json(expense)
  } catch (err) {
    res.status(500).json({ error: 'Failed to create expense.' })
  }
})

// PUT /api/groups/:id/expenses/:expenseId - Edit an expense
router.put('/:expenseId', async (req, res) => {
  try {
    const group = await findOwnedGroup(req.params.id, req.user.id)
    if (!group) {
      return res.status(404).json({ error: 'Group not found.' })
    }

    const { expenseId } = req.params
    if (!mongoose.Types.ObjectId.isValid(expenseId)) {
      return res.status(404).json({ error: 'Expense not found.' })
    }

    const expense = await Expense.findOne({ _id: expenseId, group: group._id })
    if (!expense) {
      return res.status(404).json({ error: 'Expense not found.' })
    }

    const { description, amount, paidBy, splitAmong, date } = req.body

    if (description !== undefined) {
      if (!String(description).trim()) {
        return res.status(400).json({ error: 'Description cannot be empty.' })
      }
      expense.description = String(description).trim()
    }

    if (amount !== undefined) {
      const parsedAmount = Number(amount)
      if (isNaN(parsedAmount) || parsedAmount <= 0) {
        return res.status(400).json({ error: 'Amount must be a number greater than 0.' })
      }
      expense.amount = parsedAmount
    }

    if (paidBy !== undefined) {
      if (!String(paidBy).trim()) {
        return res.status(400).json({ error: 'PaidBy cannot be empty.' })
      }
      const matchedMember = findMatchingMember(group.members, paidBy)
      if (!matchedMember) {
        return res.status(400).json({
          error: `"${String(paidBy).trim()}" is not a member of "${group.name}".`,
        })
      }
      expense.paidBy = matchedMember
    }

    if (splitAmong !== undefined) {
      const splitResult = validateSplitAmong(group.members, splitAmong)
      if (splitResult.error) {
        return res.status(400).json({ error: splitResult.error })
      }
      expense.splitAmong = splitResult.splitAmong
    }

    if (date !== undefined) {
      expense.date = new Date(date)
    }

    await expense.save()
    res.status(200).json(expense)
  } catch (err) {
    res.status(500).json({ error: 'Failed to update expense.' })
  }
})

// DELETE /api/groups/:id/expenses/:expenseId - Delete an expense
router.delete('/:expenseId', async (req, res) => {
  try {
    const group = await findOwnedGroup(req.params.id, req.user.id)
    if (!group) {
      return res.status(404).json({ error: 'Group not found.' })
    }

    const { expenseId } = req.params
    if (!mongoose.Types.ObjectId.isValid(expenseId)) {
      return res.status(404).json({ error: 'Expense not found.' })
    }

    const expense = await Expense.findOneAndDelete({ _id: expenseId, group: group._id })
    if (!expense) {
      return res.status(404).json({ error: 'Expense not found.' })
    }

    res.status(200).json({
      message: 'Expense deleted successfully.',
      deletedExpenseId: expenseId,
    })
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete expense.' })
  }
})

module.exports = router
