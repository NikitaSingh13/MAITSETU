# mailsetu

Official Node.js SDK for [MailSetu](https://mailsetu.in) — Email API for Indian Developers.

## Install

```bash
npm install mailsetu
```

## Quick start

```typescript
import MailSetu from 'mailsetu'

const mailsetu = new MailSetu('ms_live_your_key_here')

await mailsetu.emails.send({
  from: 'noreply@yourapp.com',
  to: 'user@example.com',
  subject: 'Welcome to YourApp!',
  html: '<h1>Hello!</h1><p>Thanks for signing up.</p>'
})
```

## Templates

```typescript
// Create a template once
const template = await mailsetu.templates.create({
  name: 'welcome',
  subject: 'Welcome, {{firstName}}!',
  html: '<h1>Hi {{firstName}}!</h1><p>Your order #{{orderId}} is confirmed.</p>',
  variables: ['firstName', 'orderId']
})

// Send using the template
await mailsetu.emails.send({
  from: 'orders@yourapp.com',
  to: 'customer@example.com',
  templateId: template.id,
  variables: { firstName: 'Rahul', orderId: 'ORD-1234' }
})
```

## React Hook

```tsx
import { useMailSetu } from 'mailsetu/react'

function ContactForm() {
  const { send, loading, error } = useMailSetu(process.env.NEXT_PUBLIC_MAILSETU_KEY!)

  async function handleSubmit() {
    await send({
      from: 'contact@yourapp.com',
      to: 'support@yourapp.com',
      subject: 'New contact form submission',
      text: 'Someone filled out the form.'
    })
  }

  return (
    <button onClick={handleSubmit} disabled={loading}>
      {loading ? 'Sending...' : 'Submit'}
    </button>
  )
}
```

## List & search emails

```typescript
// List recent emails
const { data, pagination } = await mailsetu.emails.list({ page: 1, limit: 20 })

// Search by recipient or subject
const results = await mailsetu.emails.list({ search: 'rahul@gmail.com' })

// Filter by status
const bounced = await mailsetu.emails.list({ status: 'bounced' })
```

## TypeScript

Full TypeScript support is built in — no `@types/` package needed.

```typescript
import type { SendEmailOptions, EmailRecord } from 'mailsetu'
```
