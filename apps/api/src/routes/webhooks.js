// Webhook handlers — SES delivery events + Razorpay payment events
const express = require('express')
const crypto = require('crypto')
const prisma = require('../lib/prisma')

const router = express.Router()

// Map SES event types to our EmailStatus enum
const EVENT_STATUS_MAP = {
  Delivery: 'DELIVERED',
  Bounce: 'BOUNCED',
  Complaint: 'COMPLAINED',
  Open: 'OPENED',
  Click: 'CLICKED'
}

// POST /webhooks/ses — receive SNS notifications from AWS SES
router.post('/ses', async (req, res) => {
  // Acknowledge immediately so SNS doesn't retry
  res.status(200).json({ received: true })

  try {
    let body
    // Handle both raw string and pre-parsed body
    if (typeof req.body === 'string') {
      body = JSON.parse(req.body)
    } else if (Buffer.isBuffer(req.body)) {
      body = JSON.parse(req.body.toString())
    } else {
      body = req.body
    }

    // Handle SNS subscription confirmation
    if (body.Type === 'SubscriptionConfirmation') {
      console.log('SNS Subscription confirmation URL:', body.SubscribeURL)
      // In production, fetch this URL to auto-confirm the subscription
      return
    }

    if (body.Type !== 'Notification') {
      return
    }

    // Parse the inner SES event message
    let message
    if (typeof body.Message === 'string') {
      message = JSON.parse(body.Message)
    } else {
      message = body.Message
    }

    const eventType = message.eventType || message.notificationType
    const messageId = message.mail?.messageId

    if (!messageId) {
      console.log('Webhook: no messageId in event, skipping')
      return
    }

    const newStatus = EVENT_STATUS_MAP[eventType]
    if (!newStatus) {
      console.log(`Webhook: unknown event type "${eventType}", ignoring`)
      return
    }

    // Build timestamp fields for the specific event
    const timestampFields = {}
    const now = new Date()
    if (eventType === 'Bounce') timestampFields.bouncedAt = now
    if (eventType === 'Open') timestampFields.openedAt = now
    if (eventType === 'Click') timestampFields.clickedAt = now
    if (eventType === 'Delivery') timestampFields.sentAt = now

    // Update the email record matching this SES message ID
    const updated = await prisma.email.updateMany({
      where: { messageId },
      data: { status: newStatus, ...timestampFields }
    })

    if (updated.count > 0) {
      console.log(`Webhook: ${eventType} event for messageId ${messageId} → status ${newStatus}`)
    } else {
      console.log(`Webhook: no email found for messageId ${messageId}`)
    }
  } catch (err) {
    console.error('Webhook processing error:', err.message)
  }
})

// POST /webhooks/razorpay — receive payment events from Razorpay
router.post('/razorpay', async (req, res) => {
  res.status(200).json({ received: true })

  try {
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET
    if (webhookSecret) {
      // Verify the webhook signature
      const signature = req.headers['x-razorpay-signature']
      const body = typeof req.body === 'string' ? req.body : JSON.stringify(req.body)
      const expected = crypto.createHmac('sha256', webhookSecret).update(body).digest('hex')
      if (expected !== signature) {
        console.log('Razorpay webhook: invalid signature, ignoring')
        return
      }
    }

    const event = typeof req.body === 'string' ? JSON.parse(req.body) : req.body
    const eventType = event.event

    if (eventType === 'payment.captured') {
      const payment = event.payload?.payment?.entity
      const orderId = payment?.order_id
      const paymentId = payment?.id

      if (!orderId) return

      // Find the stored order and mark as paid + upgrade user plan
      const record = await prisma.payment.findUnique({ where: { razorpayOrderId: orderId } })
      if (!record || record.status === 'PAID') return

      await prisma.$transaction([
        prisma.payment.update({
          where: { razorpayOrderId: orderId },
          data: { razorpayPaymentId: paymentId, status: 'PAID', paidAt: new Date() }
        }),
        prisma.user.update({
          where: { id: record.userId },
          data: { plan: record.plan }
        })
      ])
      console.log(`Razorpay webhook: payment.captured for order ${orderId}, user upgraded to ${record.plan}`)
    }

    if (eventType === 'payment.failed') {
      const orderId = event.payload?.payment?.entity?.order_id
      if (!orderId) return
      await prisma.payment.updateMany({
        where: { razorpayOrderId: orderId },
        data: { status: 'FAILED' }
      })
      console.log(`Razorpay webhook: payment.failed for order ${orderId}`)
    }
  } catch (err) {
    console.error('Razorpay webhook error:', err.message)
  }
})

module.exports = router
