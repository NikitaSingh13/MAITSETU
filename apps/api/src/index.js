require('dotenv').config()
const express = require('express')
const cors = require('cors')
const helmet = require('helmet')

const authRoutes = require('./routes/auth')
const keyRoutes = require('./routes/keys')
const domainRoutes = require('./routes/domains')
const emailRoutes = require('./routes/emails')
const templateRoutes = require('./routes/templates')
const orgRoutes = require('./routes/orgs')
const billingRoutes = require('./routes/billing')
const webhookRoutes = require('./routes/webhooks')
const { emailQueue } = require('./lib/queue')

// Start the email worker (runs in same process)
require('./workers/emailWorker')

const app = express()

// Security and parsing middleware
app.use(helmet())
app.use(cors({
  origin: [
    process.env.DASHBOARD_URL || 'http://localhost:3000',
    'http://localhost:3002'
  ],
  credentials: true
}))

// Raw body for webhook signature verification (must be before express.json)
app.use('/webhooks', express.raw({ type: 'text/plain' }))
app.use('/webhooks', express.text({ type: '*/*' }))

app.use(express.json())

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'MailSetu API',
    version: '0.1.0',
    timestamp: new Date().toISOString()
  })
})

// Public status endpoint — used by the status page
app.get('/status', async (req, res) => {
  try {
    const prisma = require('./lib/prisma')

    // Check DB connectivity
    await prisma.$queryRaw`SELECT 1`

    // Check queue depth
    const [waiting, active, failed] = await Promise.all([
      emailQueue.getWaitingCount(),
      emailQueue.getActiveCount(),
      emailQueue.getFailedCount()
    ])

    // Get 24h email stats
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000)
    const [totalToday, deliveredToday, failedToday] = await Promise.all([
      prisma.email.count({ where: { createdAt: { gte: since } } }),
      prisma.email.count({ where: { status: 'DELIVERED', createdAt: { gte: since } } }),
      prisma.email.count({ where: { status: 'FAILED', createdAt: { gte: since } } })
    ])

    const deliveryRate = totalToday > 0
      ? Math.round((deliveredToday / totalToday) * 100)
      : 100

    res.json({
      status: 'operational',
      timestamp: new Date().toISOString(),
      services: {
        api: { status: 'operational' },
        database: { status: 'operational' },
        queue: { status: 'operational', waiting, active, failed }
      },
      metrics: {
        emailsLast24h: totalToday,
        deliveredLast24h: deliveredToday,
        failedLast24h: failedToday,
        deliveryRate: `${deliveryRate}%`
      }
    })
  } catch (err) {
    res.status(503).json({
      status: 'degraded',
      timestamp: new Date().toISOString(),
      error: 'One or more services are unavailable'
    })
  }
})

// API routes
app.use('/v1/auth', authRoutes)
app.use('/v1/keys', keyRoutes)
app.use('/v1/domains', domainRoutes)
app.use('/v1/emails', emailRoutes)
app.use('/v1/templates', templateRoutes)
app.use('/v1/orgs', orgRoutes)
app.use('/v1/billing', billingRoutes)
app.use('/webhooks', webhookRoutes)

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' })
})

// Global error handler
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err)
  res.status(500).json({ error: 'Internal server error' })
})

const PORT = process.env.PORT || 3001
app.listen(PORT, () => {
  console.log(`MailSetu API running on http://localhost:${PORT}`)
})
