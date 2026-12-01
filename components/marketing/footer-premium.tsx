'use client'

import { useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { motion } from 'framer-motion'
import { Mail, Phone, MapPin, Linkedin, Instagram, Facebook, Youtube, CheckCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { subscribeToNewsletter } from '@/lib/actions/newsletter'
import { MISSION, PILLARS, SOCIAL_LINKS } from '@/lib/constants'

// The five pillars, straight from lib/constants so the footer never drifts,
// followed by the work we've done for organizations.
const PILLAR_LINKS = [
  ...PILLARS.map((p) => ({ label: p.name, href: p.href })),
  { label: 'Our work', href: '/our-work' },
]

const FREE_TOOLS = [
  { label: 'Marigold: free IEP help', href: '/programs/marigold' },
  { label: 'Free online courses', href: '/network' },
  { label: 'Courses for organizations', href: '/network/join-the-network' },
  { label: 'Travis (in development)', href: '/about/travis' },
]

const QUICK_LINKS = [
  { label: 'Our Mission', href: '/about' },
  { label: 'All Programs', href: '/programs' },
  { label: 'Enroll', href: '/get-involved/enroll' },
  { label: 'Volunteer', href: '/get-involved/volunteer' },
  { label: 'Partner With Us', href: '/get-involved/partner' },
  { label: 'Donate', href: '/get-involved/donate' },
  { label: 'Contact', href: '/contact' },
]

// Icons render only for profiles listed in SOCIAL_LINKS (lib/constants), so
// the row stays hidden until real URLs are added there.
const SOCIAL_ICONS = [
  { key: 'linkedin', icon: Linkedin, label: 'LinkedIn' },
  { key: 'instagram', icon: Instagram, label: 'Instagram' },
  { key: 'facebook', icon: Facebook, label: 'Facebook' },
  { key: 'youtube', icon: Youtube, label: 'YouTube' },
] as const

const SOCIALS = SOCIAL_ICONS.flatMap((s) => {
  const href = SOCIAL_LINKS[s.key]
  return href ? [{ ...s, href }] : []
})

export function FooterPremium() {
  const [email, setEmail] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isSubscribed, setIsSubscribed] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email) return
    setIsSubmitting(true)

    const result = await subscribeToNewsletter(email, 'footer')
    if (result.success) {
      setIsSubscribed(true)
    }
    setIsSubmitting(false)
  }

  return (
    <footer className="bg-[#0F1E45] ff-dark relative overflow-hidden">
      {/* Newsletter section */}
      <div className="border-b border-white/10">
        <div className="max-w-7xl mx-auto px-6 lg:px-12 py-16">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <h3 className="text-2xl lg:text-3xl font-bold text-white mb-3">
                The future has a newsletter.
              </h3>
              <p className="text-white/60">
                Program dates, movie nights, robot races, and wins from the community. No spam, just forward motion.
              </p>
            </div>

            {isSubscribed ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="flex items-center gap-3 px-6 py-4 rounded-xl bg-[#2B4C9B]/20 text-[var(--ff-secondary)]"
              >
                <CheckCircle className="h-5 w-5" />
                <span className="font-medium">You&apos;re in. Forward motion, delivered.</span>
              </motion.div>
            ) : (
              <form onSubmit={handleSubmit} className="flex gap-3">
                <Input
                  type="email"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-12 bg-white/5 border-white/10 text-white placeholder:text-white/40 focus:border-[var(--ff-ring)]"
                  required
                />
                <Button type="submit" disabled={isSubmitting} className="h-12 px-6 shrink-0">
                  {isSubmitting ? 'Subscribing...' : 'Subscribe'}
                </Button>
              </form>
            )}
          </div>
        </div>
      </div>

      {/* Main footer content */}
      <div className="max-w-7xl mx-auto px-6 lg:px-12 py-16">
        <div className="grid sm:grid-cols-2 lg:grid-cols-12 gap-10 lg:gap-8">
          {/* Brand column */}
          <div className="sm:col-span-2 lg:col-span-4">
            <Link href="/" className="inline-block mb-6">
              <Image
                src="/images/brand/ff-logo-horizontal-dark-bg.svg"
                alt="Forever Forward"
                width={320}
                height={50}
                className="h-10 w-auto"
              />
            </Link>
            <p className="text-white/60 text-sm leading-relaxed mb-6 max-w-sm">
              {MISSION.short}
            </p>
            <p className="text-white/40 text-xs">
              501(c)(3) Nonprofit Organization · EIN 87-0944016
              <br />
              Donations are tax-deductible to the extent allowed by law.
            </p>
            <p className="mt-4 text-white/40 text-xs">
              In partnership with{" "}
              <a
                href="https://www.find-commonground.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-white/60 hover:text-[var(--ff-accent)] transition-colors"
              >
                CommonGround
              </a>{" "}
              &amp;{" "}
              <a
                href="https://marigold.4everforward.net/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-white/60 hover:text-[var(--ff-accent)] transition-colors"
              >
                Marigold
              </a>
            </p>
          </div>

          {/* The five pillars + free tools */}
          <div className="lg:col-span-3">
            <h4 className="text-white font-semibold mb-6">What We Do</h4>
            <ul className="space-y-3">
              {PILLAR_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-white/60 hover:text-[var(--ff-accent)] transition-colors text-sm"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
            <h4 className="text-white font-semibold mt-8 mb-4">Free Tools We Built</h4>
            <ul className="space-y-3">
              {FREE_TOOLS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-white/60 hover:text-[var(--ff-accent)] transition-colors text-sm"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Quick links */}
          <div className="lg:col-span-2">
            <h4 className="text-white font-semibold mb-6">Get Involved</h4>
            <ul className="space-y-3">
              {QUICK_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-white/60 hover:text-[var(--ff-accent)] transition-colors text-sm"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div className="lg:col-span-3">
            <h4 className="text-white font-semibold mb-6">Contact</h4>
            <ul className="space-y-4">
              <li>
                <a
                  href="mailto:4ever4wardfoundation@gmail.com"
                  className="flex items-start gap-3 text-white/60 hover:text-[var(--ff-accent)] transition-colors text-sm"
                >
                  <Mail className="h-4 w-4 mt-0.5 shrink-0" />
                  <span>4ever4wardfoundation@gmail.com</span>
                </a>
              </li>
              <li>
                <a
                  href="tel:+19518775196"
                  className="flex items-start gap-3 text-white/60 hover:text-[var(--ff-accent)] transition-colors text-sm"
                >
                  <Phone className="h-4 w-4 mt-0.5 shrink-0" />
                  <span>(951) 877-5196</span>
                </a>
              </li>
              <li>
                <div className="flex items-start gap-3 text-white/60 text-sm">
                  <MapPin className="h-4 w-4 mt-0.5 shrink-0" />
                  <span>
                    6111 S Gramercy Pl, Suite 4<br />
                    Los Angeles, CA 90047
                  </span>
                </div>
              </li>
            </ul>

            {SOCIALS.length > 0 && (
              <>
                <h4 className="text-white font-semibold mt-8 mb-4">Connect</h4>
                <div className="flex gap-3">
                  {SOCIALS.map((social) => (
                    <a
                      key={social.key}
                      href={social.href}
                      aria-label={social.label}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-10 h-10 rounded-lg bg-white/5 flex items-center justify-center text-white/60 hover:bg-[#F2A93B] hover:text-[#0F1E45] transition-all"
                    >
                      <social.icon className="h-5 w-5" aria-hidden />
                    </a>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Copyright bar */}
      <div className="border-t border-white/10">
        <div className="max-w-7xl mx-auto px-6 lg:px-12 py-6">
          <div className="flex flex-col sm:flex-row justify-between items-center gap-4 text-sm text-white/40">
            <p>© {new Date().getFullYear()} Forever Forward Foundation. All rights reserved.</p>
            <div className="flex items-center gap-6">
              <Link href="/privacy" className="hover:text-white/60 transition-colors">
                Privacy Policy
              </Link>
              <Link href="/terms" className="hover:text-white/60 transition-colors">
                Terms
              </Link>
              <Link href="/accountability" className="hover:text-white/60 transition-colors">
                Accountability
              </Link>
              <Link href="/for-funders" className="hover:text-white/60 transition-colors">
                For funders
              </Link>
              <Link href="/network" className="hover:text-white/60 transition-colors">
                Sign in
              </Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  )
}
