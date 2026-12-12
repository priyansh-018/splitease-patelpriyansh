const dns = require('dns')
const express = require('express')
const mongoose = require('mongoose')
const cors = require('cors')
require('dotenv').config()

// Fallback if Node's c-ares resolver defaults to loopback without a local DNS service
if (dns.getServers().every((ip) => ip === '127.0.0.1' || ip === '::1')) {
  dns.setServers(['8.8.8.8', '1.1.1.1'])
}

const authRoutes = require('./routes/auth')
const groupRoutes = require('./routes/groups')
const expenseRoutes = require('./routes/expenses')

const app = express()
const PORT = process.env.PORT || 5000

// Middleware
const allowedOrigins = process.env.CLIENT_URL
  ? process.env.CLIENT_URL.split(',').map((url) => url.trim().replace(/\/+$/, '')).filter(Boolean)
  : ['http://localhost:5173', 'http://127.0.0.1:5173']

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true)
      const normalized = origin.replace(/\/+$/, '')
      if (allowedOrigins.includes(normalized)) {
        return callback(null, true)
      }
      return callback(new Error('Not allowed by CORS'))
    },
  })
)
app.use(express.json())

// Health check
app.get('/api/health', (req, res) => {
  const dbState = mongoose.connection.readyState
  const statusMap = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  }
  res.status(200).json({
    status: 'OK',
    server: 'SplitEasy API',
    database: statusMap[dbState] || 'unknown',
  })
})

// API Routes
app.use('/api/auth', authRoutes)
app.use('/api/groups', groupRoutes)
app.use('/api/groups/:id/expenses', expenseRoutes)

// 404 Catch-all for undefined API routes
app.use('/api/*', (req, res) => {
  res.status(404).json({ error: 'Route not found' })
})

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('Unhandled Server Error:', err)
  res.status(500).json({ error: 'Internal Server Error' })
})

// Database Connection & Server Startup
const MONGO_URI = process.env.MONGO_URI || process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/spliteasy'

mongoose
  .connect(MONGO_URI)
  .then(() => {
    console.log('✅ Connected to MongoDB successfully')
    app.listen(PORT, () => {
      console.log(`🚀 SplitEasy Server running on http://localhost:${PORT}`)
    })
  })
  .catch((err) => {
    console.error('❌ MongoDB connection error:', err.message)
    console.log('⚠️ Starting server in degraded mode (check your MONGO_URI in server/.env)...')
    app.listen(PORT, () => {
      console.log(`🚀 SplitEasy Server listening on http://localhost:${PORT} (without active DB)`)
    })
  })
