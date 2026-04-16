# MailSetu API Reference

Base URL: `https://api.mailsetu.in/v1`

MailSetu is an email API built for Indian developers. All requests to protected endpoints require an API Key passed via the `Authorization` header.

## Authentication

Create an API key in the MailSetu Dashboard. Include it in all requests to the `/emails` or `/domains` endpoints.

```http
Authorization: Bearer ms_live_YOUR_API_KEY
```

---

## Endpoints

### 1. Send Email

Send a transactional email payload. Supports HTML or Text.

`POST /emails`

**Request Body:**
```json
{
  "from": "hello@yourdomain.com",
  "to": "user@example.com",
  "subject": "Hello from MailSetu",
  "html": "<h1>Your OTP is 12345</h1>",
  "text": "Your OTP is 12345"
}
```

*Note: You may pass an array of strings in the `to` field for multiple recipients (max 50).*

**Response (202 Accepted):**
```json
{
  "id": "clxxx",
  "from": "hello@yourdomain.com",
  "to": ["user@example.com"],
  "subject": "Hello from MailSetu",
  "status": "queued",
  "createdAt": "2026-05-01T12:00:00.000Z"
}
```

---

### 2. List Domains

Fetch all verified and pending domains tied to your account.

`GET /domains`

**Response (200 OK):**
```json
{
  "data": [
    {
      "id": "clxxx",
      "domain": "yourdomain.com",
      "status": "VERIFIED",
      "createdAt": "2026-05-01T10:00:00.000Z"
    }
  ]
}
```

---

### 3. Verify Domain

Triggers SES domain identity verification logic.

`POST /domains/:id/verify`

**Response (200 OK):**
```json
{
  "status": "VERIFIED"
}
```

*(Note: In local development, this endpoint mocks a success response. In production, it relies on AWS SES DNS propagation.)*

---

### 4. Create API Key

Generate a new API key. The key value will only be returned **once**.

`POST /keys`

**Request Body:**
```json
{
  "name": "Production Key"
}
```

**Response (201 Created):**
```json
{
  "id": "clxxx",
  "name": "Production Key",
  "key": "ms_live_k8j2h4n9p0q1r3s5t7u9v2w4x6y8z0ab",
  "createdAt": "2026-05-01T12:00:00.000Z",
  "warning": "Save this key now. It will never be shown again."
}
```

---

## Node.js Expected Usage (SDK Coming Soon)

While the official `@mailsetu/mailsetu-js` npm package is under development, you can easily integrate MailSetu using standard `fetch`:

```javascript
async function sendMail() {
  const res = await fetch('https://api.mailsetu.in/v1/emails', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${process.env.MS_API_KEY}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      from: 'alerts@yourstartup.com',
      to: 'founder@yourstartup.com',
      subject: 'New User Signup',
      text: 'A new user just signed up!'
    })
  });

  const body = await res.json();
  console.log(body);
}

sendMail();
```
