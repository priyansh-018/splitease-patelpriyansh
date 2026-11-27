const express = require('express')
const router = express.Router()
const Expense = require('../models/Expense')
const Person = require('../models/Person')

// GET /api/expenses - List all expenses, newest first
router.get('/', async (req, res) => {
  try {
    const expenses = await Expense.find().sort({ date: -1, createdAt: -1 })
    res.status(200).json(expenses)
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch expenses' })
  }
})

// POST /api/expenses - Add an expense
router.post('/', async (req, res) => {
  try {
    const { description, amount, paidBy, date } = req.body

    // Validation 1: missing description
    if (!description || !description.trim()) {
      return res.status(400).json({ error: 'Description is required' })
    }

    // Validation 2: amount is not above 0
    const parsedAmount = Number(amount)
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      return res.status(400).json({ error: 'Amount must be a number greater than 0' })
    }

    // Validation 3: unknown person check
    if (!paidBy || !paidBy.trim()) {
      return res.status(400).json({ error: 'PaidBy is required' })
    }

    const trimmedPaidBy = paidBy.trim()
    const personExists = await Person.findOne({
      name: { $regex: new RegExp(`^${trimmedPaidBy}$`, 'i') },
    })

    if (!personExists) {
      return res.status(400).json({
        error: `Unknown person "${trimmedPaidBy}". Person must be registered in the group first.`,
      })
    }

    const expense = new Expense({
      description: description.trim(),
      amount: parsedAmount,
      paidBy: personExists.name,
      date: date ? new Date(date) : new Date(),
    })

    await expense.save()
    res.status(201).json(expense)
  } catch (error) {
    res.status(500).json({ error: 'Failed to create expense' })
  }
})

// PUT /api/expenses/:id - Edit an expense
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params
    const { description, amount, paidBy, date } = req.body

    const existingExpense = await Expense.findById(id)
    if (!existingExpense) {
      return res.status(404).json({ error: 'Expense not found' })
    }

    // Validation 1: description
    if (description !== undefined && (!description || !description.trim())) {
      return res.status(400).json({ error: 'Description cannot be empty' })
    }

    // Validation 2: amount
    if (amount !== undefined) {
      const parsedAmount = Number(amount)
      if (isNaN(parsedAmount) || parsedAmount <= 0) {
        return res.status(400).json({ error: 'Amount must be a number greater than 0' })
      }
    }

    // Validation 3: unknown person
    let verifiedPaidByName = existingExpense.paidBy
    if (paidBy !== undefined) {
      if (!paidBy || !paidBy.trim()) {
        return res.status(400).json({ error: 'PaidBy cannot be empty' })
      }
      const trimmedPaidBy = paidBy.trim()
      const personExists = await Person.findOne({
        name: { $regex: new RegExp(`^${trimmedPaidBy}$`, 'i') },
      })
      if (!personExists) {
        return res.status(400).json({
          error: `Unknown person "${trimmedPaidBy}". Person must be registered in the group first.`,
        })
      }
      verifiedPaidByName = personExists.name
    }

    if (description !== undefined) existingExpense.description = description.trim()
    if (amount !== undefined) existingExpense.amount = Number(amount)
    if (paidBy !== undefined) existingExpense.paidBy = verifiedPaidByName
    if (date !== undefined) existingExpense.date = new Date(date)

    await existingExpense.save()
    res.status(200).json(existingExpense)
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(404).json({ error: 'Expense not found' })
    }
    res.status(500).json({ error: 'Failed to update expense' })
  }
})

// DELETE /api/expenses/:id - Delete an expense
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params

    const expense = await Expense.findByIdAndDelete(id)
    if (!expense) {
      return res.status(404).json({ error: 'Expense not found' })
    }

    res.status(200).json({
      message: 'Expense deleted successfully',
      deletedExpenseId: id,
    })
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(404).json({ error: 'Expense not found' })
    }
    res.status(500).json({ error: 'Failed to delete expense' })
  }
})

module.exports = router
