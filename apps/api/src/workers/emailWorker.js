// BullMQ worker — processes email jobs from the queue and sends via SES
const { Worker } = require('bullmq')
const { redisConnection } = require('../lib/redis')
const { sendEmail } = require('../lib/ses')
const { incrementUsage } = require('../middleware/ratelimit')
const prisma = require('../lib/prisma')

// Process a single email job from the queue
async function processEmailJob(job) {
  const { emailId, from, to, subject, html, text, userId, month } = job.data

  console.log(`Email worker: processing job ${job.id} — emailId: ${emailId}`)

  // Mark email as SENDING
  await prisma.email.update({
    where: { id: emailId },
    data: { status: 'SENDING' }
  })

  // Check if AWS credentials are configured (skip SES in local dev without creds)
  const hasRealCreds = process.env.AWS_ACCESS_KEY_ID &&
    process.env.AWS_ACCESS_KEY_ID !== 'your_access_key_here'

  let messageId = null

  if (hasRealCreds) {
    // Send via real AWS SES
    messageId = await sendEmail({ from, to, subject, html, text, emailId })
    console.log(`Email worker: sent via SES — messageId: ${messageId}`)
  } else {
    // Mock send for local development without AWS credentials
    console.log(`Email worker: MOCK SEND — from: ${from}, to: ${to.join(', ')}, subject: "${subject}"`)
    console.log(`Email worker: (configure AWS credentials in .env to send real emails)`)
    // Simulate a short delay
    await new Promise(resolve => setTimeout(resolve, 100))
  }

  // Mark email as DELIVERED (SES webhook will also update this when real events arrive)
  await prisma.email.update({
    where: { id: emailId },
    data: {
      status: 'DELIVERED',
      messageId,
      sentAt: new Date()
    }
  })

  // Increment the user's monthly usage counter
  await incrementUsage(userId, month)

  console.log(`Email worker: email ${emailId} delivered${hasRealCreds ? '' : ' (mock)'}`)
}

// Start the BullMQ worker listening on the email queue
const emailWorker = new Worker('email-queue', processEmailJob, {
  connection: redisConnection,
  concurrency: 5 // Process up to 5 emails simultaneously
})

emailWorker.on('completed', (job) => {
  console.log(`Email worker: job ${job.id} completed`)
})

emailWorker.on('failed', (job, err) => {
  console.error(`Email worker: job ${job?.id} failed — ${err.message}`)
  // Update email status to FAILED in database
  if (job?.data?.emailId) {
    prisma.email.update({
      where: { id: job.data.emailId },
      data: { status: 'FAILED', errorMsg: err.message }
    }).catch(console.error)
  }
})

emailWorker.on('error', (err) => {
  console.error('Email worker error:', err.message)
})

console.log('Email worker started — listening for jobs on email-queue')

module.exports = emailWorker
