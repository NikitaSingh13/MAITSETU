// Email send routes — send (direct or from template), list, search, retrieve
const express = require('express')
const { z } = require('zod')
const prisma = require('../lib/prisma')
const { requireApiKey } = require('../middleware/auth')
const { checkEmailLimit, incrementUsage } = require('../middleware/ratelimit')
const { addEmailJob } = require('../lib/queue')

const router = express.Router()

// Schema for a direct email send
const sendEmailSchema = z.object({
  from: z.string().email('Invalid from address'),
  to: z.union([
    z.string().email('Invalid to address'),
    z.array(z.string().email()).min(1).max(50, 'Maximum 50 recipients per email')
  ]),
  subject: z.string().min(1, 'Subject is required').max(500, 'Subject too long').optional(),
  html: z.string().optional(),
  text: z.string().optional(),
  // Template-based send
  templateId: z.string().optional(),
  variables: z.record(z.string()).optional().default({})
})

// Render {{variable}} placeholders in a template string
function render(str, vars) {
  if (!str) return str
  return str.replace(/\{\{(\w+)\}\}/g, (_, k) => vars[k] ?? `{{${k}}}`)
}

// POST /v1/emails — accept an email request, queue it for sending
router.post('/', requireApiKey, checkEmailLimit, async (req, res) => {
  const result = sendEmailSchema.safeParse(req.body)
  if (!result.success) return res.status(400).json({ error: result.error.errors[0].message })

  let { from, to, subject, html, text, templateId, variables } = result.data
  const toAddresses = Array.isArray(to) ? to : [to]

  // If templateId provided, load and render the template
  if (templateId) {
    const template = await prisma.template.findFirst({
      where: { id: templateId, userId: req.user.id }
    })
    if (!template) return res.status(404).json({ error: 'Template not found' })
    subject = subject || render(template.subject, variables)
    html = html || render(template.html, variables)
    text = text || render(template.text, variables)
  }

  if (!subject) return res.status(400).json({ error: 'Subject is required' })
  if (!html && !text) return res.status(400).json({ error: 'Either html or text must be provided' })

  // Verify the sending domain is verified
  const fromDomain = from.split('@')[1]
  const domain = await prisma.domain.findFirst({
    where: { domain: fromDomain, userId: req.user.id, status: 'VERIFIED' }
  })
  if (!domain) {
    return res.status(400).json({
      error: `Domain ${fromDomain} is not verified. Verify it at /v1/domains`
    })
  }

  // Create email record in DB
  const email = await prisma.email.create({
    data: {
      userId: req.user.id,
      fromAddress: from,
      toAddresses,
      subject,
      status: 'QUEUED',
      templateId: templateId || null
    }
  })

  // Push to BullMQ queue for async processing
  await addEmailJob({
    emailId: email.id,
    from,
    to: toAddresses,
    subject,
    html,
    text,
    userId: req.user.id,
    month: req.emailUsage.month
  })

  return res.status(202).json({
    id: email.id,
    from: email.fromAddress,
    to: email.toAddresses,
    subject: email.subject,
    status: 'queued',
    createdAt: email.createdAt
  })
})

// GET /v1/emails — list emails with optional search/filter (paginated)
router.get('/', requireApiKey, async (req, res) => {
  const page = parseInt(req.query.page) || 1
  const limit = Math.min(parseInt(req.query.limit) || 50, 100)
  const skip = (page - 1) * limit

  // Search across subject, fromAddress, and toAddresses
  const search = req.query.search?.trim()
  const status = req.query.status?.toUpperCase()

  const where = {
    userId: req.user.id,
    ...(status && { status }),
    ...(search && {
      OR: [
        { subject: { contains: search, mode: 'insensitive' } },
        { fromAddress: { contains: search, mode: 'insensitive' } },
        { toAddresses: { has: search } }
      ]
    })
  }

  const [emails, total] = await Promise.all([
    prisma.email.findMany({ where, orderBy: { createdAt: 'desc' }, skip, take: limit }),
    prisma.email.count({ where })
  ])

  return res.json({
    data: emails,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) }
  })
})

// GET /v1/emails/:id — get a single email by ID
router.get('/:id', requireApiKey, async (req, res) => {
  const email = await prisma.email.findFirst({
    where: { id: req.params.id, userId: req.user.id }
  })
  if (!email) return res.status(404).json({ error: 'Email not found' })
  return res.json(email)
})

module.exports = router
