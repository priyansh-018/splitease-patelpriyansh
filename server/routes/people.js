const express = require('express')
const router = express.Router()
const Person = require('../models/Person')
const Expense = require('../models/Expense')

// GET /api/people - List all people
router.get('/', async (req, res) => {
  try {
    const people = await Person.find().sort({ createdAt: 1 })
    res.status(200).json(people)
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch people' })
  }
})

// POST /api/people - Add a person (Reject duplicates)
router.post('/', async (req, res) => {
  try {
    const { name } = req.body

    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Name is required' })
    }

    const trimmedName = name.trim()

    // Case-insensitive duplicate check
    const existing = await Person.findOne({
      name: { $regex: new RegExp(`^${trimmedName}$`, 'i') },
    })

    if (existing) {
      return res.status(400).json({ error: `Person with name "${trimmedName}" already exists` })
    }

    const person = new Person({ name: trimmedName })
    await person.save()

    res.status(201).json(person)
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ error: 'Person already exists' })
    }
    res.status(500).json({ error: 'Failed to create person' })
  }
})

// DELETE /api/people/:id - Remove a person and their expenses
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params

    const person = await Person.findById(id)
    if (!person) {
      return res.status(404).json({ error: 'Person not found' })
    }

    // Delete associated expenses paid by this person
    await Expense.deleteMany({ paidBy: person.name })

    // Delete the person
    await Person.findByIdAndDelete(id)

    res.status(200).json({
      message: `Person "${person.name}" and all their associated expenses were deleted`,
      deletedPersonId: id,
    })
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(404).json({ error: 'Person not found' })
    }
    res.status(500).json({ error: 'Failed to delete person' })
  }
})

module.exports = router
