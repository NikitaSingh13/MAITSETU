// Auth routes — signup, login, get current user
const express = require('express')
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const { z } = require('zod')
const prisma = require('../lib/prisma')
const { requireJwt } = require('../middleware/auth')

const router = express.Router()

// Validation schemas
const signupSchema = z.object({
  email: z.string().email('Invalid email format'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  name: z.string().min(1, 'Name is required').optional()
})

const loginSchema = z.object({
  email: z.string().email('Invalid email format'),
  password: z.string().min(1, 'Password is required')
})

// Generate a JWT token for the given user ID
function generateToken(userId) {
  return jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: '30d' })
}

// Format user object for API responses — never expose password
function formatUser(user) {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    plan: user.plan,
    createdAt: user.createdAt
  }
}

// POST /v1/auth/signup — create new account
router.post('/signup', async (req, res) => {
  const result = signupSchema.safeParse(req.body)
  if (!result.success) {
    return res.status(400).json({ error: result.error.errors[0].message })
  }

  const { email, password, name } = result.data

  // Check if email is already taken
  const existing = await prisma.user.findUnique({ where: { email } })
  if (existing) {
    return res.status(400).json({ error: 'Email already registered' })
  }

  const hashedPassword = await bcrypt.hash(password, 10)
  const user = await prisma.user.create({
    data: { email, password: hashedPassword, name: name || null }
  })

  const token = generateToken(user.id)
  return res.status(201).json({ token, user: formatUser(user) })
})

// POST /v1/auth/login — authenticate and get JWT
router.post('/login', async (req, res) => {
  const result = loginSchema.safeParse(req.body)
  if (!result.success) {
    return res.status(400).json({ error: result.error.errors[0].message })
  }

  const { email, password } = result.data

  const user = await prisma.user.findUnique({ where: { email } })
  if (!user) {
    return res.status(401).json({ error: 'Invalid email or password' })
  }

  const valid = await bcrypt.compare(password, user.password)
  if (!valid) {
    return res.status(401).json({ error: 'Invalid email or password' })
  }

  const token = generateToken(user.id)
  return res.json({ token, user: formatUser(user) })
})

// GET /v1/auth/me — get current authenticated user
router.get('/me', requireJwt, async (req, res) => {
  // Get current month usage
  const month = new Date().toISOString().slice(0, 7)
  const usage = await prisma.usage.findUnique({
    where: { userId_month: { userId: req.user.id, month } }
  })

  return res.json({
    ...req.user,
    usage: {
      month,
      count: usage ? usage.count : 0
    }
  })
})

module.exports = router
