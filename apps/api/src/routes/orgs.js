// Organization routes — create teams, invite members, manage shared resources
const express = require('express')
const { z } = require('zod')
const prisma = require('../lib/prisma')
const { requireJwt } = require('../middleware/auth')

const router = express.Router()

router.use(requireJwt)

// Convert org name to a URL-safe slug (e.g. "My Startup" → "my-startup")
function toSlug(name) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

// POST /v1/orgs — create a new organization
router.post('/', async (req, res) => {
  const schema = z.object({ name: z.string().min(2, 'Name must be at least 2 characters').max(60) })
  const result = schema.safeParse(req.body)
  if (!result.success) return res.status(400).json({ error: result.error.errors[0].message })

  const slug = toSlug(result.data.name)
  const existing = await prisma.organization.findUnique({ where: { slug } })
  if (existing) return res.status(400).json({ error: 'An organization with that name already exists' })

  const org = await prisma.organization.create({
    data: {
      name: result.data.name,
      slug,
      ownerId: req.user.id,
      members: {
        create: { userId: req.user.id, role: 'OWNER', joinedAt: new Date() }
      }
    },
    include: { members: { include: { user: { select: { id: true, email: true, name: true } } } } }
  })
  return res.status(201).json(org)
})

// GET /v1/orgs — list all orgs the user belongs to
router.get('/', async (req, res) => {
  const memberships = await prisma.orgMember.findMany({
    where: { userId: req.user.id, joinedAt: { not: null } },
    include: {
      org: {
        include: {
          _count: { select: { members: true, apiKeys: true } }
        }
      }
    }
  })
  return res.json(memberships.map(m => ({ ...m.org, myRole: m.role })))
})

// GET /v1/orgs/:id — get org details + members
router.get('/:id', async (req, res) => {
  const member = await prisma.orgMember.findFirst({
    where: { orgId: req.params.id, userId: req.user.id, joinedAt: { not: null } }
  })
  if (!member) return res.status(404).json({ error: 'Organization not found' })

  const org = await prisma.organization.findUnique({
    where: { id: req.params.id },
    include: {
      members: {
        include: { user: { select: { id: true, email: true, name: true } } },
        orderBy: { invitedAt: 'asc' }
      },
      apiKeys: {
        where: { active: true },
        select: { id: true, name: true, createdAt: true, lastUsed: true }
      }
    }
  })
  return res.json({ ...org, myRole: member.role })
})

// POST /v1/orgs/:id/invite — invite a user by email to the org
router.post('/:id/invite', async (req, res) => {
  const member = await prisma.orgMember.findFirst({
    where: { orgId: req.params.id, userId: req.user.id }
  })
  if (!member || (member.role !== 'OWNER' && member.role !== 'ADMIN')) {
    return res.status(403).json({ error: 'Only owners and admins can invite members' })
  }

  const schema = z.object({
    email: z.string().email(),
    role: z.enum(['ADMIN', 'MEMBER']).default('MEMBER')
  })
  const result = schema.safeParse(req.body)
  if (!result.success) return res.status(400).json({ error: result.error.errors[0].message })

  const invitee = await prisma.user.findUnique({ where: { email: result.data.email } })
  if (!invitee) return res.status(404).json({ error: 'No MailSetu account found with that email' })
  if (invitee.id === req.user.id) return res.status(400).json({ error: 'You are already a member' })

  const existing = await prisma.orgMember.findUnique({
    where: { orgId_userId: { orgId: req.params.id, userId: invitee.id } }
  })
  if (existing) return res.status(400).json({ error: 'User is already a member or has a pending invite' })

  const invite = await prisma.orgMember.create({
    data: { orgId: req.params.id, userId: invitee.id, role: result.data.role }
  })
  return res.status(201).json({ message: `Invite sent to ${result.data.email}`, invite })
})

// POST /v1/orgs/:id/accept — accept a pending invite
router.post('/:id/accept', async (req, res) => {
  const invite = await prisma.orgMember.findFirst({
    where: { orgId: req.params.id, userId: req.user.id, joinedAt: null }
  })
  if (!invite) return res.status(404).json({ error: 'No pending invite found' })

  const updated = await prisma.orgMember.update({
    where: { id: invite.id },
    data: { joinedAt: new Date() }
  })
  return res.json({ message: 'You have joined the organization', member: updated })
})

// DELETE /v1/orgs/:id/members/:userId — remove a member (owners only)
router.delete('/:id/members/:userId', async (req, res) => {
  const member = await prisma.orgMember.findFirst({
    where: { orgId: req.params.id, userId: req.user.id }
  })
  if (!member || member.role !== 'OWNER') {
    return res.status(403).json({ error: 'Only owners can remove members' })
  }
  if (req.params.userId === req.user.id) {
    return res.status(400).json({ error: 'Owners cannot remove themselves' })
  }

  await prisma.orgMember.deleteMany({
    where: { orgId: req.params.id, userId: req.params.userId }
  })
  return res.json({ message: 'Member removed' })
})

// DELETE /v1/orgs/:id — delete org (owner only)
router.delete('/:id', async (req, res) => {
  const org = await prisma.organization.findFirst({
    where: { id: req.params.id, ownerId: req.user.id }
  })
  if (!org) return res.status(404).json({ error: 'Organization not found or you are not the owner' })

  await prisma.organization.delete({ where: { id: org.id } })
  return res.json({ message: 'Organization deleted' })
})

module.exports = router
