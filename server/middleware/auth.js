const jwt = require('jsonwebtoken')
const User = require('../models/User')

function getJwtSecret() {
  return process.env.JWT_SECRET || 'spliteasy_dev_jwt_secret_key_2026'
}

module.exports = async function auth(req, res, next) {
  const header = req.headers.authorization
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication required. Please log in.' })
  }

  const token = header.slice(7).trim()
  if (!token) {
    return res.status(401).json({ error: 'Authentication token is missing.' })
  }

  try {
    const decoded = jwt.verify(token, getJwtSecret())
    const user = await User.findById(decoded.id).select('_id name email')
    if (!user) {
      return res.status(401).json({ error: 'Invalid or expired token.' })
    }

    req.user = {
      id: user._id.toString(),
      _id: user._id,
      name: user.name,
      email: user.email,
    }
    next()
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token.' })
  }
}
