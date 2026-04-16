// AWS SES v2 client for sending transactional emails
const { SESv2Client, SendEmailCommand } = require('@aws-sdk/client-sesv2')

const sesClient = new SESv2Client({
  region: process.env.AWS_REGION || 'ap-south-1',
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID || '',
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || ''
  }
})

// Send an email via AWS SES and return the message ID
async function sendEmail({ from, to, subject, html, text, emailId }) {
  const toAddresses = Array.isArray(to) ? to : [to]

  const params = {
    FromEmailAddress: from,
    Destination: {
      ToAddresses: toAddresses
    },
    Content: {
      Simple: {
        Subject: {
          Data: subject,
          Charset: 'UTF-8'
        },
        Body: {
          ...(html && {
            Html: { Data: html, Charset: 'UTF-8' }
          }),
          ...(text && {
            Text: { Data: text, Charset: 'UTF-8' }
          })
        }
      }
    },
    // Attach configuration set for delivery tracking events
    ...(process.env.SES_CONFIGURATION_SET && {
      ConfigurationSetName: process.env.SES_CONFIGURATION_SET
    }),
    // Tag the email with our internal ID for webhook correlation
    EmailTags: [
      { Name: 'mailsetu-id', Value: emailId }
    ]
  }

  const command = new SendEmailCommand(params)
  const response = await sesClient.send(command)
  return response.MessageId
}

module.exports = { sesClient, sendEmail }
