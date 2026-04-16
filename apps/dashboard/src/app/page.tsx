'use client'

import React, { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  motion,
  useScroll,
  useTransform,
  useSpring,
  AnimatePresence,
  useMotionValue,
} from 'framer-motion'
import {
  Zap,
  ShieldAlert,
  Terminal,
  MapPin,
  IndianRupee,
  Receipt,
  ArrowRight,
  Database,
  Globe,
  Settings
} from 'lucide-react'
import clsx from 'clsx'
import { twMerge } from 'tailwind-merge'

function cn(...inputs: (string | undefined | null | false)[]) {
  return twMerge(clsx(inputs))
}

/* ========================================================================
   GLOBAL CURSOR
   ======================================================================== */
function LiquidCursor() {
  const cursorX = useMotionValue(-100)
  const cursorY = useMotionValue(-100)
  const springConfig = { damping: 25, stiffness: 400 }
  const cursorXSpring = useSpring(cursorX, springConfig)
  const cursorYSpring = useSpring(cursorY, springConfig)
  const [isHovered, setIsHovered] = useState(false)
  const [isTouch, setIsTouch] = useState(false)

  useEffect(() => {
    // Detect touch device
    if (window.matchMedia('(pointer: coarse)').matches) {
      setIsTouch(true)
      return
    }

    const moveCursor = (e: MouseEvent) => {
      cursorX.set(e.clientX - 16)
      cursorY.set(e.clientY - 16)
    }

    const handleMouseOver = (e: MouseEvent) => {
      const target = e.target as HTMLElement
      if (target.closest('button, a, [role="button"], input')) {
        setIsHovered(true)
      } else {
        setIsHovered(false)
      }
    }

    window.addEventListener('mousemove', moveCursor)
    window.addEventListener('mouseover', handleMouseOver)
    return () => {
      window.removeEventListener('mousemove', moveCursor)
      window.removeEventListener('mouseover', handleMouseOver)
    }
  }, [cursorX, cursorY])

  if (isTouch) return null

  return (
    <>
      <motion.div
        className="fixed top-0 left-0 w-8 h-8 rounded-full pointer-events-none mix-blend-difference z-[9999]"
        style={{ x: cursorXSpring, y: cursorYSpring }}
        animate={{
          scale: isHovered ? 2.5 : 1,
          backgroundColor: isHovered ? 'rgba(255,255,255,1)' : 'rgba(255,255,255,0)',
          border: isHovered ? 'none' : '2px solid rgba(255,255,255,0.5)',
        }}
        transition={{ type: 'spring', stiffness: 300, damping: 20 }}
      />
      <motion.div
        className="fixed top-0 left-0 w-2 h-2 rounded-full pointer-events-none z-[10000] bg-brand-500 shadow-[0_0_10px_#6366F1]"
        style={{
          x: useSpring(cursorX, { stiffness: 800, damping: 40 }),
          y: useSpring(cursorY, { stiffness: 800, damping: 40 }),
          marginLeft: '12px',
          marginTop: '12px',
        }}
        animate={{ opacity: isHovered ? 0 : 1 }}
      />
    </>
  )
}

/* ========================================================================
   STARFIELD CANVAS
   ======================================================================== */
function ParticleField() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let w = (canvas.width = window.innerWidth)
    let h = (canvas.height = window.innerHeight)
    const particles: any[] = []

    for (let i = 0; i < (window.innerWidth < 768 ? 40 : 100); i++) {
      particles.push({
        x: Math.random() * w,
        y: Math.random() * h,
        r: Math.random() * 1.5,
        dx: (Math.random() - 0.5) * 0.2,
        dy: (Math.random() - 0.5) * 0.2,
      })
    }

    let animationFrameId: number
    const render = () => {
      ctx.clearRect(0, 0, w, h)
      ctx.fillStyle = 'rgba(99, 102, 241, 0.4)'
      particles.forEach((p) => {
        p.x += p.dx
        p.y += p.dy
        if (p.x < 0) p.x = w
        if (p.x > w) p.x = 0
        if (p.y < 0) p.y = h
        if (p.y > h) p.y = 0
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
        ctx.fill()
      })
      animationFrameId = requestAnimationFrame(render)
    }
    render()

    const handleResize = () => {
      w = canvas.width = window.innerWidth
      h = canvas.height = window.innerHeight
    }
    window.addEventListener('resize', handleResize)

    return () => {
      cancelAnimationFrame(animationFrameId)
      window.removeEventListener('resize', handleResize)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 pointer-events-none z-[1] mix-blend-screen opacity-50"
    />
  )
}

/* ========================================================================
   COMPONENTS
   ======================================================================== */
function CodeEditor() {
  const text = `import { MailSetu } from 'mailsetu';

const ms = new MailSetu(process.env.MS_API_KEY);

await ms.emails.send({
  from: 'hello@yourstartup.in',
  to: 'user@example.com',
  subject: 'Your OTP is 827341',
  html: '<h1>Hi there!</h1>',
});`

  const [visibleChars, setVisibleChars] = useState(0)

  useEffect(() => {
    let current = 0
    const interval = setInterval(() => {
      if (current >= text.length) {
        clearInterval(interval)
      } else {
        current += 2
        setVisibleChars(current)
      }
    }, 15)
    return () => clearInterval(interval)
  }, [text.length])

  return (
    <motion.div
      initial={{ opacity: 0, y: 20, rotateX: 10 }}
      animate={{ opacity: 1, y: 0, rotateX: 0 }}
      transition={{ duration: 1, delay: 0.2 }}
      className="relative w-full max-w-lg mx-auto md:mr-0 z-20 rounded-xl overflow-hidden border border-white/10 shadow-[0_20px_50px_rgba(99,102,241,0.15)] bg-[#111] backdrop-blur-md"
    >
      <div className="flex items-center space-x-2 px-4 py-3 bg-[#1A1A1A] border-b border-white/5">
        <div className="flex space-x-1.5">
          <div className="w-3 h-3 rounded-full bg-red-500/80" />
          <div className="w-3 h-3 rounded-full bg-yellow-500/80" />
          <div className="w-3 h-3 rounded-full bg-green-500/80" />
        </div>
        <div className="flex-1 text-center font-mono text-[10px] text-white/40">send.ts</div>
      </div>
      <div className="p-4 sm:p-6 text-sm font-mono text-zinc-300 leading-relaxed overflow-x-auto whitespace-pre-wrap">
        <span className="text-brand-500">{text.substring(0, visibleChars)}</span>
        {visibleChars < text.length && (
          <motion.span
            animate={{ opacity: [1, 0] }}
            transition={{ repeat: Infinity, duration: 0.8 }}
            className="inline-block w-2.5 h-4 bg-brand-500 ml-1 align-middle"
          />
        )}
      </div>

      <AnimatePresence>
        {visibleChars >= text.length && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="absolute bottom-4 right-4 bg-green-500/10 border border-green-500/20 text-green-400 text-xs px-3 py-1.5 rounded-full flex items-center font-mono"
          >
            <Zap className="w-3 h-3 mr-1" />
            200 OK — 143ms
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

function SectionHeading({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="text-center max-w-2xl mx-auto mb-16 md:mb-24 px-4">
      <motion.h2
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        className="text-brand-500 font-mono text-sm tracking-wider uppercase mb-3"
      >
        {subtitle}
      </motion.h2>
      <motion.p
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ delay: 0.1 }}
        className="text-3xl md:text-5xl font-display font-semibold tracking-tight text-white leading-tight"
      >
        {title}
      </motion.p>
    </div>
  )
}

function BentoItem({ colSpan, children, className }: any) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      className={cn(
        "relative rounded-3xl p-px overflow-hidden bg-gradient-to-b from-white/10 to-transparent",
        colSpan
      )}
    >
      <div className={cn("relative w-full h-full bg-[#111] rounded-3xl overflow-hidden", className)}>
        {children}
      </div>
    </motion.div>
  )
}

/* ========================================================================
   MAIN PAGE Layout
   ======================================================================== */
export default function LandingPage() {
  const router = useRouter()
  const { scrollYProgress } = useScroll()
  const navY = useTransform(scrollYProgress, [0, 0.05], [0, -100])
  
  // Parallax effects
  const heroY = useTransform(scrollYProgress, [0, 1], [0, 200])

  return (
    <main className="min-h-screen bg-[#0A0A0A] overflow-hidden selection:bg-brand-500/30 selection:text-white">
      <LiquidCursor />
      <ParticleField />

      {/* Global Background Gradients */}
      <div className="fixed inset-0 z-0 pointer-events-none">
        <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] bg-brand-500/20 blur-[120px] rounded-full mix-blend-screen" />
        <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] bg-brand-accent2/10 blur-[120px] rounded-full mix-blend-screen" />
      </div>

      <nav className="fixed top-0 left-0 w-full z-50 px-6 py-6 border-b border-white/5 bg-[#0A0A0A]/40 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center space-x-2 cursor-pointer group" onClick={() => router.push('/')}>
            <div className="text-xl font-display font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white to-white/60 group-hover:to-white transition-all">
              MailSetu
            </div>
            <div className="w-1.5 h-1.5 rounded-full bg-brand-500 animate-pulse-slow" />
          </div>

          <div className="hidden md:flex items-center space-x-8 text-sm font-medium text-zinc-400">
            <a href="#features" className="hover:text-white transition-colors">Features</a>
            <a href="#pricing" className="hover:text-white transition-colors">Pricing</a>
            <a href="/docs/api-reference.md" className="hover:text-white transition-colors">Docs</a>
          </div>

          <div className="flex items-center space-x-4">
            <button
              onClick={() => router.push('/login')}
              className="text-sm font-medium text-white/70 hover:text-white transition-colors hidden sm:block"
            >
              Sign In
            </button>
            <button
              onClick={() => router.push('/signup')}
              className="px-5 py-2 text-sm font-medium rounded-full bg-white text-black hover:bg-zinc-200 transition-colors shadow-[0_0_20px_rgba(255,255,255,0.2)]"
            >
              Get Started
            </button>
          </div>
        </div>
      </nav>

      {/* HERO SECTION */}
      <section className="relative z-10 pt-40 md:pt-52 pb-20 md:pb-32 px-6">
        <motion.div style={{ y: heroY }} className="max-w-6xl mx-auto grid md:grid-cols-2 gap-16 items-center">
          <div>
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-brand-500/10 border border-brand-500/20 text-brand-500 text-xs font-mono mb-8"
            >
              <div className="w-1.5 h-1.5 rounded-full bg-brand-500 animate-pulse" />
              <span>AWS SES Mumbai Region</span>
            </motion.div>
            
            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="text-5xl sm:text-6xl md:text-7xl font-display font-semibold tracking-tight text-white leading-[1.1] mb-6"
            >
              The Email API <br />
              <span className="bg-mumbai-sunset bg-clip-text text-transparent opacity-90 inline-block relative">
                India was waiting for.
                <motion.div
                  className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent skew-x-12 mix-blend-overlay"
                  animate={{ left: ['-100%', '200%'] }}
                  transition={{ duration: 3, repeat: Infinity, ease: 'linear' }}
                />
              </span>
            </motion.h1>
            
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="text-lg md:text-xl text-zinc-400 font-sans mb-10 max-w-md leading-relaxed"
            >
              Reliable transactional email delivery payload. Priced in Rupees. No USD drama. Seamless GST invoices.
            </motion.p>
            
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="flex flex-col sm:flex-row items-center gap-4"
            >
              <button
                onClick={() => router.push('/signup')}
                className="w-full sm:w-auto px-8 py-3.5 rounded-full bg-brand-500 text-white font-medium hover:bg-brand-400 transition-all shadow-[0_0_30px_rgba(99,102,241,0.4)] hover:shadow-[0_0_50px_rgba(99,102,241,0.6)] flex items-center justify-center group"
              >
                Send your first email
                <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
              </button>
              <button
                onClick={() => router.push('/docs/api-reference.md')}
                className="w-full sm:w-auto px-8 py-3.5 rounded-full bg-white/5 border border-white/10 text-white font-medium hover:bg-white/10 transition-colors flex items-center justify-center"
              >
                <Terminal className="w-4 h-4 mr-2" />
                Read the Docs
              </button>
            </motion.div>
          </div>

          <div className="relative">
            <div className="absolute inset-0 bg-brand-500/10 blur-[100px] rounded-full" />
            <CodeEditor />
          </div>
        </motion.div>
      </section>

      {/* BENTO GRID */}
      <section id="features" className="relative z-20 py-24 px-6 bg-[#0A0A0A]">
        <SectionHeading title="Built for scale. Priced for India." subtitle="The MailSetu Advantage" />
        
        <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-6 auto-rows-[320px]">
          {/* Mumbai Servers */}
          <BentoItem colSpan="md:col-span-2" className="p-8 md:p-12 flex flex-col justify-between group">
            <div className="relative z-10">
              <MapPin className="w-10 h-10 text-brand-accent1 mb-6" />
              <h3 className="text-3xl font-display font-semibold mb-3">Mumbai Edge Servers.</h3>
              <p className="text-zinc-400 max-w-sm">
                Deployed exclusively in the <code>ap-south-1</code> region. Enjoy single-digit latency to your Indian users compared to US-east routing lengths.
              </p>
            </div>
            {/* Visual */}
            <motion.div
              className="absolute right-[-10%] bottom-[-20%] w-[300px] h-[300px] rounded-full border border-white/10 flex items-center justify-center opacity-50 group-hover:opacity-100 transition-opacity"
            >
              <div className="w-[200px] h-[200px] rounded-full border border-brand-accent1/30 animate-pulse-slow flex items-center justify-center">
                 <div className="w-[100px] h-[100px] rounded-full bg-brand-accent1/20" />
              </div>
            </motion.div>
          </BentoItem>

          {/* GST */}
          <BentoItem className="p-8 flex flex-col justify-between bg-gradient-to-b from-[#111] to-[#131318]">
            <Receipt className="w-10 h-10 text-brand-500 mb-6" />
            <div>
              <h3 className="text-2xl font-display font-semibold mb-2">GST Ready.</h3>
              <p className="text-zinc-400 text-sm">
                Stop fighting accounting with cross-border virtual cards. Automated 18% GST invoices straight to your finance team.
              </p>
            </div>
            <div className="h-1 w-full bg-gradient-to-r from-brand-500 to-transparent mt-8" />
          </BentoItem>

          {/* Setup Time */}
          <BentoItem className="p-8 flex flex-col justify-center items-center text-center">
            <div className="text-6xl font-display font-bold text-white mb-2 tracking-tighter">
              60s
            </div>
            <div className="text-brand-500 font-mono text-sm uppercase tracking-widest mb-4">Time to First Send</div>
            <p className="text-sm text-zinc-400">
              From signing up to sending your first production-ready email via our API or SDK.
            </p>
          </BentoItem>

          {/* UPI */}
          <BentoItem colSpan="md:col-span-2" className="p-8 md:p-12 relative overflow-hidden group">
            <div className="relative z-10 w-full h-full flex flex-col sm:flex-row items-center justify-between">
              <div className="max-w-sm mb-8 sm:mb-0">
                <IndianRupee className="w-10 h-10 text-green-400 mb-6" />
                <h3 className="text-3xl font-display font-semibold mb-3">Pay via UPI.</h3>
                <p className="text-zinc-400">
                  Subscriptions linked directly to PhonePe, GPay, or NetBanking layout. No international flag blocks from RBI's recurring mandates.
                </p>
              </div>
              
              <div className="flex-shrink-0 w-48 h-48 bg-zinc-900 rounded-3xl border border-white/10 flex items-center justify-center relative overflow-hidden shadow-2xl group-hover:scale-105 transition-transform duration-500">
                <div className="absolute inset-0 bg-green-500/10" />
                <div className="w-32 h-32 border-[4px] border-dashed border-zinc-700 rounded-[2rem] flex items-center justify-center p-4">
                  <div className="grid grid-cols-2 gap-2 w-full h-full opacity-30">
                    {[...Array(4)].map((_, i) => <div key={i} className="bg-white rounded-md" />)}
                  </div>
                </div>
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-white font-mono font-bold text-lg bg-green-500 px-3 py-1 rounded-full shadow-[0_0_20px_#22c55e]">
                  PAY
                </div>
              </div>
            </div>
          </BentoItem>
        </div>
      </section>

      {/* COMPARISON TABLE */}
      <section id="pricing" className="relative z-20 py-32 px-6">
        <SectionHeading title="Compare the savings." subtitle="No USD markup" />
        
        <div className="max-w-4xl mx-auto rounded-3xl border border-white/10 bg-[#111] overflow-hidden shadow-2xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/5 bg-zinc-900/50">
                  <th className="p-6 font-mono text-zinc-400 font-medium">Feature Matrix</th>
                  <th className="p-6 font-display text-xl text-white border-x border-white/5 bg-brand-500/5">MailSetu</th>
                  <th className="p-6 font-display text-xl text-zinc-500">Resend</th>
                  <th className="p-6 font-display text-xl text-zinc-500">SendGrid</th>
                </tr>
              </thead>
              <tbody className="text-sm md:text-base divide-y divide-white/5 text-zinc-300">
                <tr className="hover:bg-white/[0.02] transition-colors">
                  <td className="p-6 font-medium">Monthly Cost (50K emails)</td>
                  <td className="p-6 border-x border-white/5 font-bold text-white bg-brand-500/5">₹499 <span className="font-mono text-xs text-brand-500 ml-1">/mo</span></td>
                  <td className="p-6 text-zinc-500">$20 /mo</td>
                  <td className="p-6 text-zinc-500">$19.95 /mo</td>
                </tr>
                <tr className="hover:bg-white/[0.02] transition-colors">
                  <td className="p-6 font-medium">Billing Currency</td>
                  <td className="p-6 border-x border-white/5 text-green-400 bg-brand-500/5">INR (₹)</td>
                  <td className="p-6 text-zinc-500">USD ($)</td>
                  <td className="p-6 text-zinc-500">USD ($)</td>
                </tr>
                <tr className="hover:bg-white/[0.02] transition-colors">
                  <td className="p-6 font-medium">Payment Options</td>
                  <td className="p-6 border-x border-white/5 bg-brand-500/5">UPI, Cards, NetBanking</td>
                  <td className="p-6 text-zinc-500">Credit Card Only</td>
                  <td className="p-6 text-zinc-500">Credit Card Only</td>
                </tr>
                <tr className="hover:bg-white/[0.02] transition-colors">
                  <td className="p-6 font-medium">Indian Tax Compliant</td>
                  <td className="p-6 border-x border-white/5 bg-brand-500/5">✅ GST Invoices</td>
                  <td className="p-6 text-zinc-500">❌ None</td>
                  <td className="p-6 text-zinc-500">❌ None</td>
                </tr>
                <tr className="hover:bg-white/[0.02] transition-colors">
                  <td className="p-6 font-medium">Avg API Latency (India)</td>
                  <td className="p-6 border-x border-white/5 bg-brand-500/5 text-green-400">~24ms</td>
                  <td className="p-6 text-zinc-500">~250ms</td>
                  <td className="p-6 text-zinc-500">~300ms</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* CTA SECTION */}
      <section className="relative z-20 py-32 px-6">
        <div className="max-w-4xl mx-auto rounded-3xl p-1 bg-gradient-to-b from-brand-500/50 to-brand-accent2/20">
          <div className="rounded-[23px] bg-[#0A0A0A] p-12 md:p-20 text-center relative overflow-hidden">
            <div className="absolute inset-0 bg-brand-500/5" />
            <motion.div
              className="absolute top-0 left-1/2 -translate-x-1/2 w-[300px] h-[300px] bg-brand-500/30 blur-[100px] rounded-full pointer-events-none"
              animate={{ opacity: [0.5, 1, 0.5] }}
              transition={{ duration: 4, repeat: Infinity }}
            />
            
            <h2 className="text-4xl md:text-5xl font-display font-semibold mb-6 text-white relative z-10 tracking-tight">
              Ready to ship?
            </h2>
            <p className="text-zinc-400 mb-10 max-w-lg mx-auto relative z-10 text-lg">
              Join Indian developers migrating off legacy infrastructure. Start sending for free today.
            </p>
            
            <button
              onClick={() => router.push('/signup')}
              className="relative z-10 px-8 py-4 rounded-full bg-white text-black font-semibold hover:scale-105 transition-transform shadow-[0_0_30px_rgba(255,255,255,0.2)]"
            >
              Get your API Key
            </button>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="relative z-20 border-t border-white/10 bg-[#050505] py-12 px-6">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row justify-between items-center text-sm font-mono text-zinc-500">
          <div className="flex items-center space-x-2 mb-4 md:mb-0">
            <Zap className="w-4 h-4 text-brand-500" />
            <span>Built by Indian Developers. Hosted in Mumbai.</span>
          </div>
          <div className="flex space-x-6">
            <a href="#" className="hover:text-white transition-colors">Twitter</a>
            <a href="mailto:support@mailsetu.in" className="hover:text-white transition-colors">Support</a>
            <a href="/docs/api-reference.md" className="hover:text-white transition-colors">API Reference</a>
          </div>
        </div>
      </footer>
    </main>
  )
}
