// Template routes — store and retrieve reusable email templates
const express = require('express')
const { z } = require('zod')
const prisma = require('../lib/prisma')
const { requireJwt, requireApiKey } = require('../middleware/auth')

const router = express.Router()

const templateSchema = z.object({
  name: z.string().min(1, 'Template name is required').max(100),
  subject: z.string().min(1, 'Subject is required').max(500),
  html: z.string().optional(),
  text: z.string().optional(),
  variables: z.array(z.string()).optional().default([])
}).refine(d => d.html || d.text, { message: 'Either html or text must be provided' })

// POST /v1/templates — create a new template (JWT or API key)
router.post('/', requireJwt, async (req, res) => {
  const result = templateSchema.safeParse(req.body)
  if (!result.success) return res.status(400).json({ error: result.error.errors[0].message })

  const { name, subject, html, text, variables } = result.data

  const existing = await prisma.template.findFirst({ where: { userId: req.user.id, name } })
  if (existing) return res.status(400).json({ error: `Template named "${name}" already exists` })

  const template = await prisma.template.create({
    data: { userId: req.user.id, name, subject, html, text, variables }
  })
  return res.status(201).json(template)
})

// GET /v1/templates — list all templates for the user
router.get('/', requireJwt, async (req, res) => {
  const templates = await prisma.template.findMany({
    where: { userId: req.user.id },
    orderBy: { updatedAt: 'desc' },
    select: { id: true, name: true, subject: true, variables: true, createdAt: true, updatedAt: true }
  })
  return res.json(templates)
})

// GET /v1/templates/:id — get a single template with full content
router.get('/:id', requireJwt, async (req, res) => {
  const template = await prisma.template.findFirst({
    where: { id: req.params.id, userId: req.user.id }
  })
  if (!template) return res.status(404).json({ error: 'Template not found' })
  return res.json(template)
})

// PUT /v1/templates/:id — update a template
router.put('/:id', requireJwt, async (req, res) => {
  const template = await prisma.template.findFirst({
    where: { id: req.params.id, userId: req.user.id }
  })
  if (!template) return res.status(404).json({ error: 'Template not found' })

  const result = templateSchema.partial().safeParse(req.body)
  if (!result.success) return res.status(400).json({ error: result.error.errors[0].message })

  const updated = await prisma.template.update({
    where: { id: template.id },
    data: result.data
  })
  return res.json(updated)
})

// DELETE /v1/templates/:id — delete a template
router.delete('/:id', requireJwt, async (req, res) => {
  const template = await prisma.template.findFirst({
    where: { id: req.params.id, userId: req.user.id }
  })
  if (!template) return res.status(404).json({ error: 'Template not found' })

  await prisma.template.delete({ where: { id: template.id } })
  return res.json({ message: 'Template deleted' })
})

// POST /v1/templates/:id/preview — render a template with variable substitution
router.post('/:id/preview', requireJwt, async (req, res) => {
  const template = await prisma.template.findFirst({
    where: { id: req.params.id, userId: req.user.id }
  })
  if (!template) return res.status(404).json({ error: 'Template not found' })

  const vars = req.body.variables || {}

  // Replace {{variableName}} placeholders with provided values
  function renderTemplate(str, variables) {
    if (!str) return str
    return str.replace(/\{\{(\w+)\}\}/g, (_, key) => variables[key] ?? `{{${key}}}`)
  }

  return res.json({
    subject: renderTemplate(template.subject, vars),
    html: renderTemplate(template.html, vars),
    text: renderTemplate(template.text, vars)
  })
})

module.exports = router
