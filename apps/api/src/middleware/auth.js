// Authentication middleware — supports both JWT (dashboard) and API key (send endpoint)
const jwt = require('jsonwebtoken')
const prisma = require('../lib/prisma')

// Verify JWT token from Authorization: Bearer <token> header
async function requireJwt(req, res, next) {
  const header = req.headers.authorization
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Token missing or invalid' })
  }

  const token = header.split(' ')[1]
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET)
    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: { id: true, email: true, name: true, plan: true, createdAt: true }
    })
    if (!user) {
      return res.status(401).json({ error: 'User not found' })
    }
    req.user = user
    next()
  } catch (err) {
    return res.status(401).json({ error: 'Token missing or invalid' })
  }
}

// Verify API key from Authorization: Bearer ms_live_xxx header
async function requireApiKey(req, res, next) {
  const header = req.headers.authorization
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Invalid API key' })
  }

  const key = header.split(' ')[1]
  if (!key.startsWith('ms_live_')) {
    return res.status(401).json({ error: 'Invalid API key' })
  }

  try {
    const apiKey = await prisma.apiKey.findUnique({
      where: { key },
      include: { user: true }
    })

    if (!apiKey || !apiKey.active) {
      return res.status(401).json({ error: 'Invalid API key' })
    }

    // Update lastUsed timestamp (fire-and-forget)
    prisma.apiKey.update({
      where: { id: apiKey.id },
      data: { lastUsed: new Date() }
    }).catch(() => {})

    req.user = apiKey.user
    req.apiKey = apiKey
    next()
  } catch (err) {
    return res.status(401).json({ error: 'Invalid API key' })
  }
}

module.exports = { requireJwt, requireApiKey }
