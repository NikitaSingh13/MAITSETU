// Rate limiting middleware — checks monthly email usage against plan limits
const prisma = require('../lib/prisma')

// Monthly email limits per plan
const PLAN_LIMITS = {
  FREE: 3000,
  STARTER: 50000,
  GROWTH: 250000
}

// Check if user has exceeded their monthly email quota
async function checkEmailLimit(req, res, next) {
  const user = req.user
  const month = new Date().toISOString().slice(0, 7) // "2025-01"

  const usage = await prisma.usage.findUnique({
    where: { userId_month: { userId: user.id, month } }
  })

  const currentCount = usage ? usage.count : 0
  const limit = PLAN_LIMITS[user.plan] || PLAN_LIMITS.FREE

  if (currentCount >= limit) {
    return res.status(429).json({
      error: `Monthly limit reached. You have used ${currentCount}/${limit} emails. Upgrade at mailsetu.in/billing`
    })
  }

  req.emailUsage = { currentCount, limit, month }
  next()
}

// Increment usage counter after a successful email send
async function incrementUsage(userId, month) {
  await prisma.usage.upsert({
    where: { userId_month: { userId, month } },
    update: { count: { increment: 1 } },
    create: { userId, month, count: 1 }
  })
}

module.exports = { checkEmailLimit, incrementUsage }
