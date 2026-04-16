// Billing routes — Razorpay order creation, payment verification, plan upgrades
const express = require('express')
const crypto = require('crypto')
const Razorpay = require('razorpay')
const prisma = require('../lib/prisma')
const { requireJwt } = require('../middleware/auth')

const router = express.Router()

// Razorpay amounts in paise (1 ₹ = 100 paise)
const PLAN_PRICES = {
  STARTER: 49900,  // ₹499
  GROWTH: 149900   // ₹1,499
}

// Initialize Razorpay client — returns null if keys not configured
function getRazorpay() {
  const keyId = process.env.RAZORPAY_KEY_ID
  const keySecret = process.env.RAZORPAY_KEY_SECRET
  if (!keyId || !keySecret) return null
  return new Razorpay({ key_id: keyId, key_secret: keySecret })
}

// POST /v1/billing/order — create a Razorpay order for a plan upgrade
router.post('/order', requireJwt, async (req, res) => {
  const { plan } = req.body
  if (!PLAN_PRICES[plan]) {
    return res.status(400).json({ error: 'Invalid plan. Choose STARTER or GROWTH' })
  }
  if (req.user.plan === plan) {
    return res.status(400).json({ error: `You are already on the ${plan} plan` })
  }

  const razorpay = getRazorpay()
  if (!razorpay) {
    return res.status(503).json({ error: 'Payment system not configured. Contact support@mailsetu.in' })
  }

  const amount = PLAN_PRICES[plan]

  // Create Razorpay order
  const order = await razorpay.orders.create({
    amount,
    currency: 'INR',
    receipt: `mailsetu_${req.user.id}_${plan}_${Date.now()}`,
    notes: { userId: req.user.id, plan, userEmail: req.user.email }
  })

  // Store the order in DB for webhook reconciliation
  await prisma.payment.create({
    data: {
      userId: req.user.id,
      razorpayOrderId: order.id,
      amount,
      plan,
      status: 'CREATED'
    }
  })

  return res.json({
    orderId: order.id,
    amount: order.amount,
    currency: order.currency,
    keyId: process.env.RAZORPAY_KEY_ID,
    user: { email: req.user.email, name: req.user.name }
  })
})

// POST /v1/billing/verify — verify payment signature after Razorpay checkout completes
router.post('/verify', requireJwt, async (req, res) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body

  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    return res.status(400).json({ error: 'Missing payment fields' })
  }

  // Verify HMAC-SHA256 signature using key_secret
  const body = `${razorpay_order_id}|${razorpay_payment_id}`
  const expectedSig = crypto
    .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET || '')
    .update(body)
    .digest('hex')

  if (expectedSig !== razorpay_signature) {
    return res.status(400).json({ error: 'Payment signature verification failed' })
  }

  // Find the stored order and upgrade the user's plan
  const payment = await prisma.payment.findUnique({ where: { razorpayOrderId: razorpay_order_id } })
  if (!payment) return res.status(404).json({ error: 'Order not found' })
  if (payment.userId !== req.user.id) return res.status(403).json({ error: 'Unauthorized' })

  // Update payment record and upgrade user plan atomically
  await prisma.$transaction([
    prisma.payment.update({
      where: { razorpayOrderId: razorpay_order_id },
      data: { razorpayPaymentId: razorpay_payment_id, status: 'PAID', paidAt: new Date() }
    }),
    prisma.user.update({
      where: { id: req.user.id },
      data: { plan: payment.plan }
    })
  ])

  return res.json({ message: `Plan upgraded to ${payment.plan} successfully!`, plan: payment.plan })
})

// GET /v1/billing/history — payment history for the current user
router.get('/history', requireJwt, async (req, res) => {
  const payments = await prisma.payment.findMany({
    where: { userId: req.user.id },
    orderBy: { createdAt: 'desc' }
  })
  return res.json(payments)
})

module.exports = router
