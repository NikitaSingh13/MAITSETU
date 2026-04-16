// Seed script — creates a test user for local development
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
  console.log('Login: test@mailsetu.local / password123')
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
