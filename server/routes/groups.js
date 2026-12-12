const express = require('express')
const mongoose = require('mongoose')
const Group = require('../models/Group')
const Expense = require('../models/Expense')
const auth = require('../middleware/auth')
const { calculateSettlements } = require('../utils/settlements')

const router = express.Router()
router.use(auth)

function validateMembers(members) {
  if (!Array.isArray(members)) {
    return { error: 'Members must be a list of 2 to 6 names.' }
  }

  const cleaned = members.map((m) => String(m || '').trim()).filter(Boolean)
  if (cleaned.length < 2 || cleaned.length > 6) {
    return { error: 'A group must have between 2 and 6 members.' }
  }

  const seen = new Set()
  for (const name of cleaned) {
    const key = name.toLowerCase()
    if (seen.has(key)) {
      return { error: `Duplicate member name "${name}" is not allowed.` }
    }
    seen.add(key)
  }

  return { members: cleaned }
}

function findMatchingMember(members, candidate) {
  const target = String(candidate || '').trim().toLowerCase()
  return members.find((m) => m.toLowerCase() === target) || null
}

// GET /api/groups - List only the logged-in user's groups
router.get('/', async (req, res) => {
  try {
    const groups = await Group.find({ owner: req.user.id }).sort({ createdAt: -1 })
    res.status(200).json(groups)
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch groups.' })
  }
})

// POST /api/groups - Create a group
router.post('/', async (req, res) => {
  try {
    const { name, members } = req.body

    if (!name || !String(name).trim()) {
      return res.status(400).json({ error: 'Group name is required.' })
    }

    const result = validateMembers(members)
    if (result.error) {
      return res.status(400).json({ error: result.error })
    }

    const group = await Group.create({
      name: String(name).trim(),
      owner: req.user.id,
      members: result.members,
    })

    res.status(201).json(group)
  } catch (err) {
    res.status(500).json({ error: 'Failed to create group.' })
  }
})

// PUT /api/groups/:id - Rename group or add a member (Stretch Goal)
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({ error: 'Group not found.' })
    }

    const group = await Group.findOne({ _id: id, owner: req.user.id })
    if (!group) {
      return res.status(404).json({ error: 'Group not found.' })
    }

    const { name, members, newMember } = req.body

    if (name !== undefined) {
      if (!String(name).trim()) {
        return res.status(400).json({ error: 'Group name cannot be empty.' })
      }
      group.name = String(name).trim()
    }

    if (newMember !== undefined) {
      const trimmed = String(newMember).trim()
      if (!trimmed) {
        return res.status(400).json({ error: 'Member name cannot be empty.' })
      }
      if (group.members.length >= 6) {
        return res.status(400).json({ error: 'Maximum 6 members allowed in a group.' })
      }
      if (group.members.some((m) => m.toLowerCase() === trimmed.toLowerCase())) {
        return res.status(400).json({ error: `"${trimmed}" is already in this group.` })
      }
      group.members.push(trimmed)
    } else if (members !== undefined) {
      const result = validateMembers(members)
      if (result.error) {
        return res.status(400).json({ error: result.error })
      }
      group.members = result.members
    }

    await group.save()
    res.status(200).json(group)
  } catch (err) {
    res.status(500).json({ error: 'Failed to update group.' })
  }
})

// DELETE /api/groups/:id - Delete a group and its expenses
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({ error: 'Group not found.' })
    }

    const group = await Group.findOne({ _id: id, owner: req.user.id })
    if (!group) {
      return res.status(404).json({ error: 'Group not found.' })
    }

    await Expense.deleteMany({ group: group._id })
    await Group.findByIdAndDelete(group._id)

    res.status(200).json({
      message: `Group "${group.name}" and its expenses were deleted.`,
      deletedGroupId: id,
    })
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete group.' })
  }
})

// GET /api/groups/:id/settlements - Compute group totals, balances, and payments
router.get('/:id/settlements', async (req, res) => {
  try {
    const { id } = req.params
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({ error: 'Group not found.' })
    }

    const group = await Group.findOne({ _id: id, owner: req.user.id })
    if (!group) {
      return res.status(404).json({ error: 'Group not found.' })
    }

    const expenses = await Expense.find({ group: group._id })
    const result = calculateSettlements(group.members, expenses)
    res.status(200).json(result)
  } catch (err) {
    res.status(500).json({ error: 'Failed to calculate settlements.' })
  }
})

// POST /api/groups/:id/settlements/pay - Mark a settle-up payment as paid (Stretch Goal)
router.post('/:id/settlements/pay', async (req, res) => {
  try {
    const { id } = req.params
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({ error: 'Group not found.' })
    }

    const group = await Group.findOne({ _id: id, owner: req.user.id })
    if (!group) {
      return res.status(404).json({ error: 'Group not found.' })
    }

    const { from, to, amount } = req.body
    const matchedFrom = findMatchingMember(group.members, from)
    const matchedTo = findMatchingMember(group.members, to)

    if (!matchedFrom || !matchedTo || matchedFrom === matchedTo) {
      return res.status(400).json({ error: 'Valid payer and receiver members are required.' })
    }

    const parsedAmount = Number(amount)
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      return res.status(400).json({ error: 'Settlement amount must be greater than 0.' })
    }

    const settlementExpense = await Expense.create({
      group: group._id,
      description: `Settlement: ${matchedFrom} paid ${matchedTo}`,
      amount: parsedAmount,
      paidBy: matchedFrom,
      splitAmong: [matchedTo],
      isSettlement: true,
    })

    const expenses = await Expense.find({ group: group._id })
    const settlements = calculateSettlements(group.members, expenses)

    res.status(201).json({ settlementExpense, settlements })
  } catch (err) {
    res.status(500).json({ error: 'Failed to record settlement payment.' })
  }
})

module.exports = router
