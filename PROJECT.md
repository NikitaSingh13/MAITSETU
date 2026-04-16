# MailSetu — Project Overview

> Email API for Indian Developers. Priced in ₹. Built in Mumbai. No USD drama.

---

## What is MailSetu?

MailSetu is a transactional email API — exactly like Resend, Postmark, or SendGrid — but built specifically for Indian developers and startups.

A developer integrates MailSetu into their app in 10 minutes. After that, whenever their app needs to send an email (welcome email, OTP, invoice, password reset, order confirmation) — they call MailSetu's API and it delivers that email reliably.

That's it. Simple infrastructure product.

---

## The Problem We're Solving

Every Indian startup that needs to send transactional emails today has to:

- Pay in USD (Resend = $20/mo, SendGrid = $19.95/mo)
- Deal with currency conversion fees
- Get no GST invoice (not tax-deductible in India)
- Use servers in US/EU (higher latency for Indian users)
- Get support only in US timezones
- Fight with international cards or virtual cards just to sign up

There is no Indian email API. Zero. We're building it.

---

## Who Is Our Customer?

**Primary:** Indian developers building SaaS products, side projects, or freelance client work.

**Secondary:** Indian startups (seed/bootstrapped) who are currently paying Resend/SendGrid in USD.

**Sweet spot user:** A CSE grad who just launched their first SaaS or freelance project. They know how to use an API. They don't want to set up their own SMTP server. They want something that just works, in rupees.

---

## How It Works (User Journey)

```
1. Developer signs up at mailsetu.in
2. Creates an API key
3. Adds their sending domain (e.g. theirapp.com)
4. Copies DNS records we show them → pastes into their domain registrar
5. Domain gets verified
6. Calls our API to send emails from their app
7. Sees real-time logs and delivery status in dashboard
8. Pays ₹499/mo via UPI when they outgrow free tier
```

---

## Pricing

| Plan | Price | Emails/month | Who it's for |
|------|-------|-------------|--------------|
| Free | ₹0 | 3,000 | Side projects, testing |
| Starter | ₹499/mo | 50,000 | Early-stage startups |
| Growth | ₹1,499/mo | 250,000 | Growing products |

Resend charges $20/mo (~₹1,670) for 50,000 emails. We charge ₹499. Same thing, Indian servers, Indian billing.

---

## What We're NOT Building (Scope Control)

- ❌ Marketing email / newsletters (that's Mailchimp's job)
- ❌ Email editor / drag-and-drop builder
- ❌ CRM or contact management
- ❌ WhatsApp API (Phase 2, after we have users)
- ❌ SMS (Phase 3)
- ❌ Multi-region (start Mumbai only)

We are building ONE thing well: reliable transactional email delivery via a clean API.

---

## Tech Stack Summary

| Layer | Technology | Why |
|-------|-----------|-----|
| API Server | Node.js + Express | Fast to build, great AWS SDK |
| Database | PostgreSQL + Prisma | Reliable, great for logs/queries |
| Queue | BullMQ + Redis | Async email sending, auto-retry |
| Email Sending | AWS SES Mumbai | Cheapest + Indian region |
| Dashboard | Next.js 14 + Tailwind | Deploy free on Vercel |
| Payments | Razorpay | UPI + cards + GST invoice |
| Hosting | AWS Lightsail | Simple, cheap, fixed pricing |

---

## Repository Structure

```
mailsetu/
├── PROJECT.md          ← This file
├── AGENT.md            ← AI agent instructions
├── apps/
│   ├── api/            ← Express backend (Node.js)
│   └── dashboard/      ← Next.js frontend
├── packages/
│   └── mailsetu-js/    ← npm SDK (built last)
└── docs/
    └── api-reference.md
```

---

## Development Phases

### Phase 0 — Local Setup (NOW, before buying anything)
Get entire project running on local machine. Use SQLite instead of RDS. Use local Redis. Use SES in sandbox mode (free). Goal: every feature works locally before spending a rupee.

### Phase 1 — Core API (Local → Working)
- User auth (signup/login/JWT)
- API key creation and validation
- Domain add + DNS record generation
- Send email endpoint
- Email queue with BullMQ
- SES integration
- Webhook to receive delivery events

### Phase 2 — Dashboard (Local → Working)
- Login/signup UI
- Email logs table
- Domain management page
- API key management page
- Analytics charts
- Billing page (Razorpay)

### Phase 3 — Deploy (After May 1st stipend)
- Buy domain
- Set up AWS Lightsail
- Set up RDS PostgreSQL
- Configure SES production access
- Deploy API + Dashboard
- Launch

---

## Local Development Setup

Everything runs locally with zero cost using:
- **PostgreSQL** via Docker (or sqlite for even simpler)
- **Redis** via Docker
- **AWS SES** in sandbox mode (free, limited to verified emails)
- **Next.js** on localhost:3000
- **Express API** on localhost:3001

No cloud costs until Phase 3.

---

## Key Metrics to Track After Launch

- MRR (Monthly Recurring Revenue) — target ₹5,000 by Month 2
- Emails sent per day — target 10,000/day by Month 3
- Delivery rate — must stay above 98%
- Bounce rate — must stay below 2%
- Active users — target 50 by Month 3

---

## Competitive Position

| | MailSetu | Resend | Postmark | SendGrid |
|--|---------|--------|----------|---------|
| Price (50K emails) | ₹499 | $20 | $15 | $19.95 |
| INR billing | ✅ | ❌ | ❌ | ❌ |
| UPI payment | ✅ | ❌ | ❌ | ❌ |
| GST invoice | ✅ | ❌ | ❌ | ❌ |
| Mumbai servers | ✅ | ❌ | ❌ | ❌ |
| IST support | ✅ | ❌ | ❌ | ❌ |
| Free tier | 3K/mo | 3K/mo | 100/mo | Gone |

---

## Definition of Done (for each step)

Every step in AGENT.md has a "test checklist" at the bottom.
A step is COMPLETE only when ALL test cases in that checklist pass.
Do not move to the next step until the current one is fully green.