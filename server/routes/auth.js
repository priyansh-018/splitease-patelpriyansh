const express = require('express')
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const User = require('../models/User')
const auth = require('../middleware/auth')

const router = express.Router()

function getJwtSecret() {
  return process.env.JWT_SECRET || 'spliteasy_dev_jwt_secret_key_2026'
}

function signToken(userId) {
  return jwt.sign({ id: userId.toString() }, getJwtSecret(), { expiresIn: '7d' })
}

function sanitizeUser(user) {
  return {
    id: user._id.toString(),
    _id: user._id,
    name: user.name,
    email: user.email,
  }
}

// POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    const { name, email, password } = req.body

    if (!name || !String(name).trim()) {
      return res.status(400).json({ error: 'Name is required.' })
    }
    if (!email || !String(email).trim() || !/^\S+@\S+\.\S+$/.test(String(email).trim())) {
      return res.status(400).json({ error: 'Please enter a valid email address.' })
    }
    if (!password || String(password).length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long.' })
    }

    const normalizedEmail = String(email).trim().toLowerCase()
    const existing = await User.findOne({ email: normalizedEmail })
    if (existing) {
      return res.status(400).json({ error: 'An account with this email is already registered.' })
    }

    const hashedPassword = await bcrypt.hash(String(password), 10)
    const user = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      password: hashedPassword,
    })

    const token = signToken(user._id)
    res.status(201).json({ token, user: sanitizeUser(user) })
  } catch (err) {
    if (err.code === 11000) {
      return res.status(400).json({ error: 'An account with this email is already registered.' })
    }
    res.status(500).json({ error: 'Failed to register user.' })
  }
})

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body

    if (!email || !String(email).trim() || !password) {
      return res.status(400).json({ error: 'Email and password are required.' })
    }

    const normalizedEmail = String(email).trim().toLowerCase()
    const user = await User.findOne({ email: normalizedEmail }).select('+password')
    if (!user) {
      return res.status(401).json({ error: 'Incorrect email or password.' })
    }

    const isMatch = await bcrypt.compare(String(password), user.password)
    if (!isMatch) {
      return res.status(401).json({ error: 'Incorrect email or password.' })
    }

    const token = signToken(user._id)
    res.status(200).json({ token, user: sanitizeUser(user) })
  } catch (err) {
    res.status(500).json({ error: 'Failed to log in.' })
  }
})

// GET /api/auth/me
router.get('/me', auth, (req, res) => {
  res.status(200).json(req.user)
})

module.exports = router
