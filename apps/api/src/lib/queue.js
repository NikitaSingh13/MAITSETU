// BullMQ queue for async email sending with auto-retry
const { Queue } = require('bullmq')
const { redisConnection } = require('./redis')

// Email queue — jobs are processed by emailWorker.js
const emailQueue = new Queue('email-queue', {
  connection: redisConnection,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 2000 // 2s, 4s, 8s
    },
    removeOnComplete: 100, // Keep last 100 completed jobs
    removeOnFail: 200      // Keep last 200 failed jobs
  }
})

// Add an email job to the queue
async function addEmailJob(emailData) {
  const job = await emailQueue.add('send-email', emailData)
  return job.id
}

module.exports = { emailQueue, addEmailJob }
