// API key routes — create, list, revoke keys
const express = require('express')
const crypto = require('crypto')
const { z } = require('zod')
const prisma = require('../lib/prisma')
const { requireJwt } = require('../middleware/auth')

const router = express.Router()

// All key routes require JWT authentication
router.use(requireJwt)

// Generate an API key with the ms_live_ prefix
function generateApiKey() {
  const random = crypto.randomBytes(24).toString('hex').slice(0, 32)
  return `ms_live_${random}`
}

// Mask a key for display — show first 12 and last 4 chars only
function maskKey(key) {
  return `${key.slice(0, 12)}...${key.slice(-4)}`
}

// POST /v1/keys — create a new API key (key shown only once)
router.post('/', async (req, res) => {
  const schema = z.object({ name: z.string().min(1, 'Key name is required') })
  const result = schema.safeParse(req.body)
  if (!result.success) {
    return res.status(400).json({ error: result.error.errors[0].message })
  }

  const key = generateApiKey()
  const apiKey = await prisma.apiKey.create({
    data: {
      name: result.data.name,
      key,
      userId: req.user.id
    }
  })

  // Return full key — this is the ONLY time it will be shown
  return res.status(201).json({
    id: apiKey.id,
    name: apiKey.name,
    key: apiKey.key,
    createdAt: apiKey.createdAt,
    warning: 'Save this key now. It will never be shown again.'
  })
})

// GET /v1/keys — list all keys for the user (keys are masked)
router.get('/', async (req, res) => {
  const keys = await prisma.apiKey.findMany({
    where: { userId: req.user.id },
    orderBy: { createdAt: 'desc' }
  })

  return res.json(keys.map(k => ({
    id: k.id,
    name: k.name,
    key: maskKey(k.key),
    active: k.active,
    lastUsed: k.lastUsed,
    createdAt: k.createdAt
  })))
})

// DELETE /v1/keys/:id — revoke (soft-delete) a key
router.delete('/:id', async (req, res) => {
  const apiKey = await prisma.apiKey.findFirst({
    where: { id: req.params.id, userId: req.user.id }
  })

  if (!apiKey) {
    return res.status(404).json({ error: 'Key not found' })
  }

  await prisma.apiKey.update({
    where: { id: apiKey.id },
    data: { active: false }
  })

  return res.json({ message: 'API key revoked successfully' })
})

module.exports = router
