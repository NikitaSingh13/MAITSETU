# AGENT.md — MailSetu Build Instructions

> You are building MailSetu — an email API for Indian developers.
> Read PROJECT.md first. Then follow these steps IN ORDER.
> Do NOT skip steps. Do NOT start the next step until all test cases pass.

---

## Agent Rules (Read Before Anything)

1. **One step at a time.** Complete a step fully before starting the next.
2. **No unnecessary packages.** Only install what the step explicitly needs.
3. **No TypeScript** in the API (use plain Node.js/JS for speed). Dashboard can use TypeScript.
4. **Comments in code** — every function must have a 1-line comment explaining what it does.
5. **Error messages must be human-readable** — "Invalid API key" not "401 Unauthorized".
6. **Environment variables** — never hardcode secrets. Always use `.env` file.
7. **Test before moving on** — run the test cases in each step before proceeding.
8. **Keep it simple** — if there are two ways to do something, pick the simpler one.

---

## Current Status Tracker

```
[ ] Step 0  — Local environment setup
[ ] Step 1  — Project scaffolding
[ ] Step 2  — Database schema
[ ] Step 3  — User auth (signup + login)
[ ] Step 4  — API key system
[ ] Step 5  — Domain management
[ ] Step 6  — Email send endpoint
[ ] Step 7  — BullMQ queue + email worker
[ ] Step 8  — AWS SES integration (sandbox)
[ ] Step 9  — SES webhook handler
[ ] Step 10 — Dashboard: auth pages
[ ] Step 11 — Dashboard: email logs
[ ] Step 12 — Dashboard: domain setup
[ ] Step 13 — Dashboard: API keys
[ ] Step 14 — Dashboard: analytics
[ ] Step 15 — Dashboard: billing (Razorpay)
[ ] Step 16 — npm SDK
[ ] Step 17 — Full local integration test
[ ] Step 18 — Production deploy (after May 1)
```

---

## Step 0 — Local Environment Setup

**Goal:** Get all tools installed on local machine. Zero cloud needed.

### What to install

```bash
# 1. Node.js (use v20 LTS)
# Check: node --version should show v20.x.x
# Download from: https://nodejs.org

# 2. Docker Desktop
# Download from: https://www.docker.com/products/docker-desktop
# This gives us PostgreSQL + Redis locally for free

# 3. Git
# Check: git --version
# Download from: https://git-scm.com

# 4. VS Code + Cursor
# Use Cursor for AI-assisted coding
# Download from: https://cursor.so
```

### Start local PostgreSQL and Redis with Docker

Create this file at the ROOT of your project folder as `docker-compose.yml`:

```yaml
version: '3.8'
services:
  postgres:
    image: postgres:15
    environment:
      POSTGRES_USER: mailsetu
      POSTGRES_PASSWORD: mailsetu_local
      POSTGRES_DB: mailsetu_dev
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"

volumes:
  postgres_data:
```

```bash
# Start both services
docker-compose up -d

# Verify they're running
docker ps
# You should see two containers running: postgres and redis
```

### Test Cases for Step 0

```bash
# TC-0.1: Node is installed
node --version
# Expected: v20.x.x or higher

# TC-0.2: npm is installed
npm --version
# Expected: 9.x.x or higher

# TC-0.3: Docker is running
docker ps
# Expected: shows running containers (or empty list, no error)

# TC-0.4: PostgreSQL is reachable
docker exec -it $(docker ps -q --filter name=postgres) psql -U mailsetu -d mailsetu_dev -c "SELECT 1;"
# Expected: returns "1" with no error

# TC-0.5: Redis is reachable
docker exec -it $(docker ps -q --filter name=redis) redis-cli ping
# Expected: PONG

# TC-0.6: Git is installed
git --version
# Expected: git version 2.x.x
```

**✅ Step 0 is DONE when all 6 test cases pass. Share the output with me.**

---

## Step 1 — Project Scaffolding

**Goal:** Create the folder structure and install all base dependencies.

### What agent should create

```bash
# Create monorepo structure
mkdir mailsetu
cd mailsetu
git init

# Create apps
mkdir -p apps/api
mkdir -p apps/dashboard
mkdir -p packages/mailsetu-js
mkdir -p docs
```

### API package.json (apps/api/package.json)

Agent should create this with these exact dependencies:

```json
{
  "name": "@mailsetu/api",
  "version": "0.1.0",
  "description": "MailSetu API server",
  "main": "src/index.js",
  "scripts": {
    "dev": "nodemon src/index.js",
    "start": "node src/index.js",
    "db:migrate": "npx prisma migrate dev",
    "db:studio": "npx prisma studio",
    "db:seed": "node prisma/seed.js"
  },
  "dependencies": {
    "@aws-sdk/client-sesv2": "^3.0.0",
    "@prisma/client": "^5.0.0",
    "bcryptjs": "^2.4.3",
    "bullmq": "^5.0.0",
    "cors": "^2.8.5",
    "dotenv": "^16.0.0",
    "express": "^4.18.0",
    "helmet": "^7.0.0",
    "ioredis": "^5.0.0",
    "jsonwebtoken": "^9.0.0",
    "zod": "^3.22.0"
  },
  "devDependencies": {
    "nodemon": "^3.0.0",
    "prisma": "^5.0.0"
  }
}
```

### API folder structure agent should create

```
apps/api/
├── src/
│   ├── index.js
│   ├── routes/
│   │   ├── auth.js
│   │   ├── emails.js
│   │   ├── domains.js
│   │   ├── keys.js
│   │   └── webhooks.js
│   ├── middleware/
│   │   ├── auth.js
│   │   └── ratelimit.js
│   ├── workers/
│   │   └── emailWorker.js
│   └── lib/
│       ├── prisma.js
│       ├── redis.js
│       ├── queue.js
│       └── ses.js
├── prisma/
│   ├── schema.prisma
│   └── seed.js
├── .env.example
├── .env
├── .gitignore
└── package.json
```

### .env.example (apps/api/.env.example)

```bash
# Database
DATABASE_URL="postgresql://mailsetu:mailsetu_local@localhost:5432/mailsetu_dev"

# Redis
REDIS_URL="redis://localhost:6379"

# JWT
JWT_SECRET="change-this-to-a-random-64-character-string"

# AWS (get from AWS Console → IAM → Create user → Programmatic access)
AWS_REGION="ap-south-1"
AWS_ACCESS_KEY_ID="your_access_key_here"
AWS_SECRET_ACCESS_KEY="your_secret_key_here"
SES_CONFIGURATION_SET="mailsetu-events"

# App URLs
API_URL="http://localhost:3001"
DASHBOARD_URL="http://localhost:3000"

# Razorpay (add later in Step 15)
RAZORPAY_KEY_ID=""
RAZORPAY_KEY_SECRET=""
RAZORPAY_WEBHOOK_SECRET=""
```

### .gitignore

```
node_modules/
.env
.env.local
dist/
.DS_Store
*.log
```

### Basic src/index.js (just to confirm server starts)

```javascript
require('dotenv').config()
const express = require('express')
const cors = require('cors')
const helmet = require('helmet')

const app = express()

app.use(helmet())
app.use(cors())
app.use(express.json())

app.get('/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    service: 'MailSetu API',
    version: '0.1.0',
    timestamp: new Date().toISOString()
  })
})

const PORT = process.env.PORT || 3001
app.listen(PORT, () => {
  console.log(`MailSetu API running on http://localhost:${PORT}`)
})
```

### Test Cases for Step 1

```bash
# TC-1.1: Project structure exists
ls apps/api/src/routes/
# Expected: auth.js  emails.js  domains.js  keys.js  webhooks.js

# TC-1.2: Dependencies install without errors
cd apps/api && npm install
# Expected: no errors, node_modules created

# TC-1.3: Server starts
cd apps/api && npm run dev
# Expected: "MailSetu API running on http://localhost:3001"

# TC-1.4: Health endpoint responds
curl http://localhost:3001/health
# Expected: {"status":"ok","service":"MailSetu API",...}

# TC-1.5: .env file exists and has all required keys
cat apps/api/.env | grep -c "="
# Expected: 10 or more (one per env var)
```

**✅ Step 1 is DONE when all 5 test cases pass. Share the output with me.**

---

## Step 2 — Database Schema

**Goal:** Define all database tables using Prisma and run migrations.

### Prisma Schema (apps/api/prisma/schema.prisma)

Agent should create this EXACTLY:

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

// ─── USERS ────────────────────────────────────────────────
model User {
  id        String   @id @default(cuid())
  email     String   @unique
  name      String?
  password  String
  plan      Plan     @default(FREE)
  gstin     String?
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  apiKeys   ApiKey[]
  domains   Domain[]
  emails    Email[]
  usage     Usage[]

  @@index([email])
}

enum Plan {
  FREE
  STARTER
  GROWTH
}

// ─── API KEYS ─────────────────────────────────────────────
model ApiKey {
  id        String    @id @default(cuid())
  name      String
  key       String    @unique
  userId    String
  user      User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  active    Boolean   @default(true)
  lastUsed  DateTime?
  createdAt DateTime  @default(now())

  @@index([key])
  @@index([userId])
}

// ─── DOMAINS ──────────────────────────────────────────────
model Domain {
  id          String       @id @default(cuid())
  domain      String       @unique
  userId      String
  user        User         @relation(fields: [userId], references: [id], onDelete: Cascade)
  status      DomainStatus @default(PENDING)
  dkimTokens  String[]
  createdAt   DateTime     @default(now())
  verifiedAt  DateTime?

  @@index([userId])
  @@index([domain])
}

enum DomainStatus {
  PENDING
  VERIFIED
  FAILED
}

// ─── EMAILS ───────────────────────────────────────────────
model Email {
  id          String      @id @default(cuid())
  userId      String
  user        User        @relation(fields: [userId], references: [id], onDelete: Cascade)
  messageId   String?
  fromAddress String
  toAddresses String[]
  subject     String
  status      EmailStatus @default(QUEUED)
  createdAt   DateTime    @default(now())
  sentAt      DateTime?
  openedAt    DateTime?
  clickedAt   DateTime?
  bouncedAt   DateTime?
  errorMsg    String?

  @@index([userId])
  @@index([messageId])
  @@index([status])
  @@index([createdAt])
}

enum EmailStatus {
  QUEUED
  SENDING
  DELIVERED
  OPENED
  CLICKED
  BOUNCED
  COMPLAINED
  FAILED
}

// ─── USAGE ────────────────────────────────────────────────
model Usage {
  id        String   @id @default(cuid())
  userId    String
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  month     String
  count     Int      @default(0)
  updatedAt DateTime @updatedAt

  @@unique([userId, month])
  @@index([userId])
}
```

### After schema is created, agent runs:

```bash
cd apps/api
npx prisma migrate dev --name "init"
# This creates all tables in your local PostgreSQL
```

### Seed file (prisma/seed.js) — creates a test user

```javascript
const { PrismaClient } = require('@prisma/client')
const bcrypt = require('bcryptjs')

const prisma = new PrismaClient()

async function main() {
  // Create a test user for local development
  const user = await prisma.user.upsert({
    where: { email: 'test@mailsetu.local' },
    update: {},
    create: {
      email: 'test@mailsetu.local',
      name: 'Test User',
      password: await bcrypt.hash('password123', 10),
      plan: 'STARTER'
    }
  })
  console.log('Seed user created:', user.email)
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
```

### Test Cases for Step 2

```bash
# TC-2.1: Migration runs without errors
cd apps/api && npx prisma migrate dev --name "init"
# Expected: "Your database is now in sync with your schema."

# TC-2.2: All tables exist in database
docker exec -it $(docker ps -q --filter name=postgres) psql -U mailsetu -d mailsetu_dev -c "\dt"
# Expected: List showing User, ApiKey, Domain, Email, Usage tables

# TC-2.3: Prisma Studio opens
cd apps/api && npx prisma studio
# Expected: Opens browser at localhost:5555 showing all tables

# TC-2.4: Seed runs successfully
cd apps/api && npm run db:seed
# Expected: "Seed user created: test@mailsetu.local"

# TC-2.5: Seed user is in database
docker exec -it $(docker ps -q --filter name=postgres) psql -U mailsetu -d mailsetu_dev -c "SELECT email, plan FROM \"User\";"
# Expected: test@mailsetu.local | STARTER
```

**✅ Step 2 is DONE when all 5 test cases pass. Share the output with me.**

---

## Step 3 — User Auth (Signup + Login)

**Goal:** Working signup and login endpoints. Returns JWT token.

### Endpoints to build

```
POST /v1/auth/signup  → creates user, returns JWT
POST /v1/auth/login   → validates password, returns JWT
GET  /v1/auth/me      → returns current user (requires JWT)
```

### Request/Response format

**POST /v1/auth/signup**
```json
// Request body
{
  "email": "dev@theirapp.com",
  "password": "theirpassword",
  "name": "Rahul Kumar"
}

// Success response (201)
{
  "token": "eyJhbGci...",
  "user": {
    "id": "clxxx",
    "email": "dev@theirapp.com",
    "name": "Rahul Kumar",
    "plan": "FREE"
  }
}

// Error responses
// 400: {"error": "Email already registered"}
// 400: {"error": "Password must be at least 8 characters"}
// 400: {"error": "Invalid email format"}
```

**POST /v1/auth/login**
```json
// Request body
{ "email": "dev@theirapp.com", "password": "theirpassword" }

// Success (200)
{ "token": "eyJhbGci...", "user": { ... } }

// Errors
// 401: {"error": "Invalid email or password"}
```

**GET /v1/auth/me** (requires `Authorization: Bearer <token>`)
```json
// Success (200)
{
  "id": "clxxx",
  "email": "dev@theirapp.com",
  "name": "Rahul Kumar",
  "plan": "FREE",
  "createdAt": "2025-01-01T00:00:00.000Z"
}
// 401: {"error": "Token missing or invalid"}
```

### Test Cases for Step 3

```bash
# TC-3.1: Signup with valid data
curl -X POST http://localhost:3001/v1/auth/signup \
  -H "Content-Type: application/json" \
  -d '{"email":"newdev@test.com","password":"password123","name":"New Dev"}'
# Expected: 201 with token and user object

# TC-3.2: Signup with same email again
curl -X POST http://localhost:3001/v1/auth/signup \
  -H "Content-Type: application/json" \
  -d '{"email":"newdev@test.com","password":"password123","name":"New Dev"}'
# Expected: 400 with {"error":"Email already registered"}

# TC-3.3: Signup with short password
curl -X POST http://localhost:3001/v1/auth/signup \
  -H "Content-Type: application/json" \
  -d '{"email":"another@test.com","password":"123","name":"Test"}'
# Expected: 400 with password error message

# TC-3.4: Login with correct credentials
curl -X POST http://localhost:3001/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"newdev@test.com","password":"password123"}'
# Expected: 200 with token

# TC-3.5: Login with wrong password
curl -X POST http://localhost:3001/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"newdev@test.com","password":"wrongpassword"}'
# Expected: 401 with {"error":"Invalid email or password"}

# TC-3.6: Get current user with valid token
# (replace TOKEN with the token from TC-3.4)
curl http://localhost:3001/v1/auth/me \
  -H "Authorization: Bearer TOKEN"
# Expected: 200 with user object (no password field)

# TC-3.7: Get current user without token
curl http://localhost:3001/v1/auth/me
# Expected: 401 with error message
```

**✅ Step 3 is DONE when all 7 test cases pass. Share the output with me.**

---

## Step 4 — API Key System

**Goal:** Users can create and revoke API keys. Keys are used to authenticate email sending.

### Endpoints

```
POST   /v1/keys          → create new API key
GET    /v1/keys          → list all keys for user
DELETE /v1/keys/:id      → revoke (soft-delete) a key
```

### API Key Format

Keys must look like: `ms_live_` followed by 32 random characters.
Example: `ms_live_k8j2h4n9p0q1r3s5t7u9v2w4x6y8z0ab`

This format is recognizable (ms = mailsetu) and clearly a live key.

### Request/Response format

**POST /v1/keys** (requires JWT auth)
```json
// Request
{ "name": "Production App" }

// Response (201) — KEY IS SHOWN ONLY ONCE
{
  "id": "clxxx",
  "name": "Production App",
  "key": "ms_live_k8j2h4n9p0q1r3s5t7u9v2w4x6y8z0ab",
  "createdAt": "2025-01-01T00:00:00.000Z",
  "warning": "Save this key now. It will never be shown again."
}
```

**GET /v1/keys** (requires JWT auth)
```json
// Response — note: key is MASKED, not shown
[
  {
    "id": "clxxx",
    "name": "Production App",
    "key": "ms_live_k8j2...z0ab",
    "active": true,
    "lastUsed": "2025-01-15T10:30:00.000Z",
    "createdAt": "2025-01-01T00:00:00.000Z"
  }
]
```

**DELETE /v1/keys/:id** (requires JWT auth)
```json
// Response (200)
{ "message": "API key revoked successfully" }

// Error
// 404: {"error": "Key not found"}
```

### Test Cases for Step 4

```bash
# First, get a JWT token (from Step 3 login)
TOKEN=$(curl -s -X POST http://localhost:3001/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"newdev@test.com","password":"password123"}' | jq -r '.token')

# TC-4.1: Create an API key
curl -X POST http://localhost:3001/v1/keys \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"My Test Key"}'
# Expected: 201, key starts with "ms_live_", warning message included

# TC-4.2: Key format is correct
# Take the key from TC-4.1 and verify it starts with ms_live_
# Expected: key begins with "ms_live_"

# TC-4.3: List keys — key is masked
curl http://localhost:3001/v1/keys \
  -H "Authorization: Bearer $TOKEN"
# Expected: array with one key, key field shows "ms_live_xxxx...xxxx" (masked)

# TC-4.4: Create second key
curl -X POST http://localhost:3001/v1/keys \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"Staging Key"}'
# Expected: 201, different key value

# TC-4.5: List shows 2 keys
curl http://localhost:3001/v1/keys \
  -H "Authorization: Bearer $TOKEN"
# Expected: array with 2 items

# TC-4.6: Revoke a key (replace KEY_ID with actual id from TC-4.1)
curl -X DELETE http://localhost:3001/v1/keys/KEY_ID \
  -H "Authorization: Bearer $TOKEN"
# Expected: 200 with success message

# TC-4.7: Revoked key is inactive
curl http://localhost:3001/v1/keys \
  -H "Authorization: Bearer $TOKEN"
# Expected: revoked key has "active": false

# TC-4.8: Cannot create key without auth
curl -X POST http://localhost:3001/v1/keys \
  -H "Content-Type: application/json" \
  -d '{"name":"Test"}'
# Expected: 401 error
```

**✅ Step 4 is DONE when all 8 test cases pass. Share the output with me.**

---

## Step 5 — Domain Management

**Goal:** Users can add domains and get the DNS records they need to add. Domain verification is checked against AWS SES.

### Note on local testing

In local dev, we skip actual AWS verification. We'll add a mock endpoint that lets us manually mark a domain as verified. Real verification is wired up in Step 8 (AWS SES).

### Endpoints

```
POST /v1/domains              → add a domain, get DNS records
GET  /v1/domains              → list all domains
GET  /v1/domains/:id          → get one domain with DNS records
POST /v1/domains/:id/verify   → trigger verification check
DELETE /v1/domains/:id        → remove domain
```

**POST /v1/domains**
```json
// Request
{ "domain": "theirapp.com" }

// Response (201)
{
  "id": "clxxx",
  "domain": "theirapp.com",
  "status": "PENDING",
  "dnsRecords": {
    "dkim": [
      {
        "type": "CNAME",
        "name": "token1._domainkey.theirapp.com",
        "value": "token1.dkim.amazonses.com"
      },
      {
        "type": "CNAME", 
        "name": "token2._domainkey.theirapp.com",
        "value": "token2.dkim.amazonses.com"
      },
      {
        "type": "CNAME",
        "name": "token3._domainkey.theirapp.com",
        "value": "token3.dkim.amazonses.com"
      }
    ],
    "spf": {
      "type": "TXT",
      "name": "theirapp.com",
      "value": "v=spf1 include:amazonses.com ~all"
    }
  },
  "instructions": "Add these DNS records to your domain registrar. Verification usually takes 24-48 hours."
}
```

### Mock verify endpoint (local dev only)

```
POST /v1/domains/:id/mock-verify
→ immediately sets domain status to VERIFIED
→ only works in development (NODE_ENV !== 'production')
```

### Test Cases for Step 5

```bash
TOKEN=$(curl -s -X POST http://localhost:3001/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"newdev@test.com","password":"password123"}' | jq -r '.token')

# TC-5.1: Add a domain
curl -X POST http://localhost:3001/v1/domains \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"domain":"testapp.com"}'
# Expected: 201, status "PENDING", dnsRecords with 3 DKIM CNAMEs and 1 SPF TXT

# TC-5.2: Add same domain again
curl -X POST http://localhost:3001/v1/domains \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"domain":"testapp.com"}'
# Expected: 400, error "Domain already added"

# TC-5.3: Add invalid domain
curl -X POST http://localhost:3001/v1/domains \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"domain":"not-a-valid-domain"}'
# Expected: 400 with validation error

# TC-5.4: List domains
curl http://localhost:3001/v1/domains \
  -H "Authorization: Bearer $TOKEN"
# Expected: array with testapp.com, status PENDING

# TC-5.5: Mock verify (local dev)
DOMAIN_ID=$(curl -s http://localhost:3001/v1/domains \
  -H "Authorization: Bearer $TOKEN" | jq -r '.[0].id')

curl -X POST http://localhost:3001/v1/domains/$DOMAIN_ID/mock-verify \
  -H "Authorization: Bearer $TOKEN"
# Expected: 200, status changes to VERIFIED

# TC-5.6: List shows VERIFIED status
curl http://localhost:3001/v1/domains \
  -H "Authorization: Bearer $TOKEN"
# Expected: testapp.com shows status "VERIFIED"

# TC-5.7: Delete a domain
curl -X DELETE http://localhost:3001/v1/domains/$DOMAIN_ID \
  -H "Authorization: Bearer $TOKEN"
# Expected: 200 success message

# TC-5.8: Deleted domain no longer in list
curl http://localhost:3001/v1/domains \
  -H "Authorization: Bearer $TOKEN"
# Expected: empty array
```

**✅ Step 5 is DONE when all 8 test cases pass. Share the output with me.**

---

## Step 6 — Email Send Endpoint (no queue yet)

**Goal:** POST /v1/emails accepts an email request, validates it, and stores it. Actual sending comes in Step 7.

This step builds the endpoint. Sending is mocked for now.

### Authentication for this endpoint

This endpoint uses **API key** auth (not JWT).
The developer passes their `ms_live_xxx` key in the Authorization header.
```
Authorization: Bearer ms_live_k8j2h4n9p0q1r3s5t7u9v2w4x6y8z0ab
```

### Endpoint

```
POST /v1/emails
```

**Request:**
```json
{
  "from": "noreply@testapp.com",
  "to": "user@gmail.com",
  "subject": "Welcome to TestApp!",
  "html": "<h1>Welcome!</h1><p>Thanks for joining.</p>",
  "text": "Welcome! Thanks for joining."
}
```

**Validations (all must pass):**
- `from` is a valid email
- `from` domain must be VERIFIED in database for this user
- `to` is valid email OR array of valid emails (max 50)
- `subject` is not empty, max 500 chars
- At least one of `html` or `text` must be provided

**Response (202 — Accepted, not 200):**
```json
{
  "id": "clxxx",
  "from": "noreply@testapp.com",
  "to": ["user@gmail.com"],
  "subject": "Welcome to TestApp!",
  "status": "queued",
  "createdAt": "2025-01-01T00:00:00.000Z"
}
```

**Error responses:**
```json
// Domain not verified
// 400: {"error":"Domain testapp.com is not verified. Verify it at /v1/domains"}

// Invalid API key
// 401: {"error":"Invalid API key"}

// Rate limit exceeded
// 429: {"error":"Monthly limit reached. You have used 3000/3000 emails. Upgrade at mailsetu.in/billing"}
```

### Test Cases for Step 6

```bash
# Setup: Get API key (from Step 4) and verify a domain (from Step 5)
# Make sure you have:
# - An active API key: ms_live_xxx
# - A verified domain: testapp.com

API_KEY="ms_live_your_key_here"

# TC-6.1: Send email with verified domain
curl -X POST http://localhost:3001/v1/emails \
  -H "Authorization: Bearer $API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "from": "noreply@testapp.com",
    "to": "recipient@gmail.com",
    "subject": "Test email",
    "html": "<h1>Hello!</h1>",
    "text": "Hello!"
  }'
# Expected: 202 with id, status "queued"

# TC-6.2: Check email is in database
curl http://localhost:3001/v1/emails/EMAIL_ID \
  -H "Authorization: Bearer $API_KEY"
# Expected: 200 with email details, status "queued"

# TC-6.3: Send from unverified domain
curl -X POST http://localhost:3001/v1/emails \
  -H "Authorization: Bearer $API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"from":"noreply@notverified.com","to":"user@gmail.com","subject":"Test","html":"<p>Hi</p>"}'
# Expected: 400 with domain not verified error

# TC-6.4: Send with invalid API key
curl -X POST http://localhost:3001/v1/emails \
  -H "Authorization: Bearer ms_live_fakekeyhere" \
  -H "Content-Type: application/json" \
  -d '{"from":"noreply@testapp.com","to":"user@gmail.com","subject":"Test","html":"<p>Hi</p>"}'
# Expected: 401 error

# TC-6.5: Send without subject
curl -X POST http://localhost:3001/v1/emails \
  -H "Authorization: Bearer $API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"from":"noreply@testapp.com","to":"user@gmail.com","html":"<p>Hi</p>"}'
# Expected: 400 validation error

# TC-6.6: Send without html AND text
curl -X POST http://localhost:3001/v1/emails \
  -H "Authorization: Bearer $API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"from":"noreply@testapp.com","to":"user@gmail.com","subject":"Test"}'
# Expected: 400, "Either html or text must be provided"

# TC-6.7: Send to multiple recipients
curl -X POST http://localhost:3001/v1/emails \
  -H "Authorization: Bearer $API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "from": "noreply@testapp.com",
    "to": ["user1@gmail.com","user2@gmail.com"],
    "subject": "Multi-recipient test",
    "text": "Hello everyone"
  }'
# Expected: 202, to is array with 2 addresses
```

**✅ Step 6 is DONE when all 7 test cases pass. Share the output with me.**

---

## Step 7 — BullMQ Queue + Email Worker

**Goal:** Email sends go into a Redis queue. A worker processes them asynchronously. In this step the worker logs "would send email" (actual SES in Step 8).

### What changes in Step 7

The send endpoint from Step 6 now:
1. Creates email record in DB (status: QUEUED) ← same
2. Pushes job to BullMQ queue ← NEW
3. Returns 202 immediately ← same

The worker (new process):
1. Picks job from queue
2. Logs: "Sending email ID: xxx to: xxx"
3. Updates email status to DELIVERED (mock)
4. Logs: "Email ID: xxx delivered (mock)"

### Queue setup

Queue name: `email-queue`
Job name: `send-email`
Retry: 3 attempts with exponential backoff (2s, 4s, 8s)

### Test Cases for Step 7

```bash
# TC-7.1: Worker starts without errors
# In one terminal: cd apps/api && npm run dev
# Check logs show "Email worker started"
# Expected: "Email worker started" in console

# TC-7.2: Send email goes to queue
curl -X POST http://localhost:3001/v1/emails \
  -H "Authorization: Bearer $API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"from":"noreply@testapp.com","to":"test@gmail.com","subject":"Queue test","html":"<p>Hi</p>"}'
# Expected: 202 response is immediate (under 100ms)

# TC-7.3: Worker processes the job
# Check console logs after TC-7.2
# Expected: logs show "Sending email ID: xxx" then "Email delivered (mock)"

# TC-7.4: Email status updates in database
EMAIL_ID="id from TC-7.2 response"
curl http://localhost:3001/v1/emails/$EMAIL_ID \
  -H "Authorization: Bearer $API_KEY"
# Expected: status changed from "queued" to "delivered"

# TC-7.5: Send 5 emails rapidly — all get processed
for i in 1 2 3 4 5; do
  curl -s -X POST http://localhost:3001/v1/emails \
    -H "Authorization: Bearer $API_KEY" \
    -H "Content-Type: application/json" \
    -d "{\"from\":\"noreply@testapp.com\",\"to\":\"test$i@gmail.com\",\"subject\":\"Bulk test $i\",\"html\":\"<p>Email $i</p>\"}"
done
# Expected: all 5 return 202, worker processes all 5 in console logs

# TC-7.6: Usage counter increments
curl http://localhost:3001/v1/auth/me \
  -H "Authorization: Bearer $JWT_TOKEN"
# Expected: response shows usage or check database Usage table
```

**✅ Step 7 is DONE when all 6 test cases pass. Share the output with me.**

---

## Step 8 — AWS SES Integration

**Goal:** Replace mock sending with real AWS SES. Still in sandbox mode (can only send to verified emails).

### Pre-requirements for Step 8

Before starting this step, do these in AWS Console (free, sandbox only):
1. Go to AWS SES → ap-south-1 (Mumbai)
2. Verify your personal email (for testing): SES → Verified Identities → Create identity → Email address
3. Create IAM user with SES permission → get Access Key + Secret
4. Add keys to `.env` file

### What changes

`src/lib/ses.js` — replace mock with real SES SDK call.
Worker calls real SES instead of logging mock.

### Test Cases for Step 8

```bash
# TC-8.1: AWS credentials are configured
cd apps/api && node -e "
const { SESv2Client, GetAccountCommand } = require('@aws-sdk/client-sesv2');
const client = new SESv2Client({ region: 'ap-south-1' });
client.send(new GetAccountCommand({})).then(r => console.log('SES connected:', r.SendingEnabled)).catch(console.error);
"
# Expected: "SES connected: false" (false = sandbox mode, that's correct)

# TC-8.2: Send to your verified email
curl -X POST http://localhost:3001/v1/emails \
  -H "Authorization: Bearer $API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "from": "noreply@testapp.com",
    "to": "YOUR_VERIFIED_EMAIL@gmail.com",
    "subject": "MailSetu real email test!",
    "html": "<h1>It works!</h1><p>This email was sent via MailSetu + AWS SES Mumbai.</p>",
    "text": "It works! This email was sent via MailSetu + AWS SES Mumbai."
  }'
# Expected: 202, email arrives in your inbox within 1-2 minutes

# TC-8.3: SES message ID is saved
EMAIL_ID="from TC-8.2 response"
curl http://localhost:3001/v1/emails/$EMAIL_ID \
  -H "Authorization: Bearer $API_KEY"
# Expected: messageId field is populated with SES message ID (not null)

# TC-8.4: Send to unverified email fails gracefully (sandbox restriction)
curl -X POST http://localhost:3001/v1/emails \
  -H "Authorization: Bearer $API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"from":"noreply@testapp.com","to":"random@unverified.com","subject":"Test","html":"<p>Hi</p>"}'
# Expected: email is created (202), but worker catches SES error, email status becomes "failed"
# Error message is saved: "Email address is not verified" or similar

# TC-8.5: Failed email has error message in database
# Check the email from TC-8.4
curl http://localhost:3001/v1/emails/FAILED_EMAIL_ID \
  -H "Authorization: Bearer $API_KEY"
# Expected: status "failed", errorMsg shows SES rejection reason
```

**✅ Step 8 is DONE when all 5 test cases pass, and a real email lands in your inbox.**

---

## Step 9 — SES Webhook Handler

**Goal:** Handle delivery events from AWS SES (delivered, bounced, opened, clicked) and update email status.

### Local webhook testing

Use ngrok to expose localhost to AWS SNS:
```bash
# Install ngrok free account: https://ngrok.com
ngrok http 3001
# Copy the https URL: https://xxxxx.ngrok.io
# Use it in AWS SNS subscription: https://xxxxx.ngrok.io/webhooks/ses
```

### Test Cases for Step 9

```bash
# TC-9.1: Webhook endpoint accepts SNS subscription confirmation
# This happens automatically when you add webhook URL to SNS
# Expected: AWS confirms subscription in console, no error in your logs

# TC-9.2: Simulate a Delivery event (send this to your webhook manually)
curl -X POST http://localhost:3001/webhooks/ses \
  -H "Content-Type: text/plain" \
  -d '{
    "Type": "Notification",
    "Message": "{\"eventType\":\"Delivery\",\"mail\":{\"messageId\":\"YOUR_SES_MESSAGE_ID\"}}"
  }'
# Expected: 200 OK, email status in DB updated to DELIVERED

# TC-9.3: Simulate a Bounce event
curl -X POST http://localhost:3001/webhooks/ses \
  -H "Content-Type: text/plain" \
  -d '{
    "Type": "Notification",
    "Message": "{\"eventType\":\"Bounce\",\"mail\":{\"messageId\":\"YOUR_SES_MESSAGE_ID\"}}"
  }'
# Expected: 200 OK, email status updated to BOUNCED, bouncedAt timestamp set

# TC-9.4: Simulate an Open event
curl -X POST http://localhost:3001/webhooks/ses \
  -H "Content-Type: text/plain" \
  -d '{
    "Type": "Notification",
    "Message": "{\"eventType\":\"Open\",\"mail\":{\"messageId\":\"YOUR_SES_MESSAGE_ID\"}}"
  }'
# Expected: 200 OK, status updated to OPENED, openedAt timestamp set

# TC-9.5: Unknown event type is ignored gracefully
curl -X POST http://localhost:3001/webhooks/ses \
  -H "Content-Type: text/plain" \
  -d '{"Type":"Notification","Message":"{\"eventType\":\"Unknown\",\"mail\":{\"messageId\":\"xxx\"}}"}'
# Expected: 200 OK, no database change, no error in logs
```

**✅ Step 9 is DONE when all 5 test cases pass.**

---

## Step 10–15 — Dashboard

**Each dashboard step follows the same pattern:**
1. Agent builds the page in Next.js
2. You run it locally
3. You share a screenshot or walkthrough
4. I give you specific test cases to verify

Dashboard steps will be detailed once Steps 1–9 are complete and the API is solid.

---

## Step 16 — npm SDK

Detailed instructions given after dashboard is complete.

---

## Step 17 — Full Integration Test

A complete end-to-end test of every feature working together. Instructions given after all previous steps are done.

---

## Step 18 — Production Deploy (After May 1st)

```
1. Purchase domain (mailsetu.in or similar)
2. Create AWS Lightsail instance (Mumbai, $10/mo plan)
3. Set up RDS PostgreSQL (t3.micro)
4. Request SES production access
5. Configure Cloudflare for DNS
6. Deploy API with PM2
7. Deploy Dashboard to Vercel
8. Configure Razorpay live keys
9. Run full test suite against production
10. Launch 🚀
```

Full step-by-step deploy instructions given when we reach this stage.

---

## Common Errors and Fixes

### "Cannot connect to database"
```bash
# Check Docker is running
docker ps
# If postgres container is missing, start it
docker-compose up -d
```

### "Redis connection refused"
```bash
# Check Redis is running
docker exec -it $(docker ps -q --filter name=redis) redis-cli ping
# Expected: PONG
# If error, restart: docker-compose restart redis
```

### "Prisma client not generated"
```bash
cd apps/api && npx prisma generate
```

### "JWT_SECRET not set"
```bash
# Check your .env file has JWT_SECRET
cat apps/api/.env | grep JWT_SECRET
# Must not be empty
```

### "AWS credentials invalid"
```bash
# Test credentials
aws sts get-caller-identity
# Must return your AWS account ID
```