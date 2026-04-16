// Domain management routes — add, list, verify, delete domains
const express = require('express')
const { z } = require('zod')
const prisma = require('../lib/prisma')
const { requireJwt } = require('../middleware/auth')

const router = express.Router()

// All domain routes require JWT authentication
router.use(requireJwt)

// Validate domain format (e.g. "example.com", not a URL or bare hostname)
const domainSchema = z.object({
  domain: z.string()
    .min(3, 'Domain is too short')
    .regex(/^[a-zA-Z0-9][a-zA-Z0-9-]{0,61}[a-zA-Z0-9]?\.[a-zA-Z]{2,}$/, 'Invalid domain format. Use format: example.com')
})

// Build the DNS records the user needs to add to their registrar
function buildDnsRecords(domain, dkimTokens) {
  return {
    dkim: dkimTokens.map((token, i) => ({
      type: 'CNAME',
      name: `${token}._domainkey.${domain}`,
      value: `${token}.dkim.amazonses.com`
    })),
    spf: {
      type: 'TXT',
      name: domain,
      value: 'v=spf1 include:amazonses.com ~all'
    }
  }
}

// Generate mock DKIM tokens for local dev (real ones come from SES in Step 8)
function generateMockDkimTokens() {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789'
  return Array.from({ length: 3 }, () =>
    Array.from({ length: 20 }, () => chars[Math.floor(Math.random() * chars.length)]).join('')
  )
}

// POST /v1/domains — add a new domain and get DNS records
router.post('/', async (req, res) => {
  const result = domainSchema.safeParse(req.body)
  if (!result.success) {
    return res.status(400).json({ error: result.error.errors[0].message })
  }

  const { domain } = result.data

  // Check if domain already exists globally
  const existing = await prisma.domain.findUnique({ where: { domain } })
  if (existing) {
    return res.status(400).json({ error: 'Domain already added' })
  }

  // Generate DKIM tokens (local dev: mock; production: from SES)
  let dkimTokens = generateMockDkimTokens()

  if (process.env.NODE_ENV === 'production' && process.env.AWS_ACCESS_KEY_ID !== 'your_access_key_here') {
    try {
      const { sesClient } = require('../lib/ses')
      const { CreateEmailIdentityCommand } = require('@aws-sdk/client-sesv2')
      const result = await sesClient.send(new CreateEmailIdentityCommand({ EmailIdentity: domain }))
      if (result.DkimAttributes?.Tokens) {
        dkimTokens = result.DkimAttributes.Tokens
      }
    } catch (err) {
      console.error('SES domain registration error:', err.message)
    }
  }

  const newDomain = await prisma.domain.create({
    data: {
      domain,
      userId: req.user.id,
      dkimTokens
    }
  })

  return res.status(201).json({
    id: newDomain.id,
    domain: newDomain.domain,
    status: newDomain.status,
    dnsRecords: buildDnsRecords(domain, dkimTokens),
    instructions: 'Add these DNS records to your domain registrar. Verification usually takes 24-48 hours.'
  })
})

// GET /v1/domains — list all domains for the user
router.get('/', async (req, res) => {
  const domains = await prisma.domain.findMany({
    where: { userId: req.user.id },
    orderBy: { createdAt: 'desc' }
  })

  return res.json(domains.map(d => ({
    id: d.id,
    domain: d.domain,
    status: d.status,
    dnsRecords: buildDnsRecords(d.domain, d.dkimTokens),
    createdAt: d.createdAt,
    verifiedAt: d.verifiedAt
  })))
})

// GET /v1/domains/:id — get one domain with full DNS records
router.get('/:id', async (req, res) => {
  const domain = await prisma.domain.findFirst({
    where: { id: req.params.id, userId: req.user.id }
  })

  if (!domain) {
    return res.status(404).json({ error: 'Domain not found' })
  }

  return res.json({
    id: domain.id,
    domain: domain.domain,
    status: domain.status,
    dnsRecords: buildDnsRecords(domain.domain, domain.dkimTokens),
    createdAt: domain.createdAt,
    verifiedAt: domain.verifiedAt
  })
})

// POST /v1/domains/:id/verify — trigger verification check against SES
router.post('/:id/verify', async (req, res) => {
  const domain = await prisma.domain.findFirst({
    where: { id: req.params.id, userId: req.user.id }
  })

  if (!domain) {
    return res.status(404).json({ error: 'Domain not found' })
  }

  // In production, check SES for verification status
  if (process.env.NODE_ENV === 'production') {
    try {
      const { sesClient } = require('../lib/ses')
      const { GetEmailIdentityCommand } = require('@aws-sdk/client-sesv2')
      const sesResult = await sesClient.send(new GetEmailIdentityCommand({ EmailIdentity: domain.domain }))

      const verified = sesResult.DkimAttributes?.Status === 'SUCCESS'
      await prisma.domain.update({
        where: { id: domain.id },
        data: {
          status: verified ? 'VERIFIED' : 'PENDING',
          verifiedAt: verified ? new Date() : null
        }
      })

      return res.json({ status: verified ? 'VERIFIED' : 'PENDING', message: verified ? 'Domain is verified' : 'DNS records not yet propagated. Try again in a few hours.' })
    } catch (err) {
      return res.status(500).json({ error: 'Failed to check verification status' })
    }
  }

  return res.json({ status: domain.status, message: 'Use /mock-verify endpoint for local testing' })
})

// POST /v1/domains/:id/mock-verify — instantly verify a domain in development
router.post('/:id/mock-verify', async (req, res) => {
  if (process.env.NODE_ENV === 'production') {
    return res.status(403).json({ error: 'Mock verify is not available in production' })
  }

  const domain = await prisma.domain.findFirst({
    where: { id: req.params.id, userId: req.user.id }
  })

  if (!domain) {
    return res.status(404).json({ error: 'Domain not found' })
  }

  const updated = await prisma.domain.update({
    where: { id: domain.id },
    data: { status: 'VERIFIED', verifiedAt: new Date() }
  })

  return res.json({ id: updated.id, domain: updated.domain, status: updated.status, verifiedAt: updated.verifiedAt })
})

// DELETE /v1/domains/:id — remove a domain
router.delete('/:id', async (req, res) => {
  const domain = await prisma.domain.findFirst({
    where: { id: req.params.id, userId: req.user.id }
  })

  if (!domain) {
    return res.status(404).json({ error: 'Domain not found' })
  }

  await prisma.domain.delete({ where: { id: domain.id } })
  return res.json({ message: 'Domain removed successfully' })
})

module.exports = router
