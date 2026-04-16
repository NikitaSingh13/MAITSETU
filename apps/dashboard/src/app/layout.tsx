import type { Metadata } from 'next'
import { Inter, Outfit } from 'next/font/google'
import './globals.css'

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' })
const outfit = Outfit({ subsets: ['latin'], variable: '--font-outfit' })

export const metadata: Metadata = {
  title: 'MailSetu — Email API for Indian Developers',
  description: 'Transactional email API. Priced in ₹. Built in Mumbai.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${outfit.variable} dark`}>
      <body className="antialiased font-sans bg-[#0A0A0A] text-white selection:bg-brand-500/30 selection:text-white">
        {children}
      </body>
    </html>
  )
}
