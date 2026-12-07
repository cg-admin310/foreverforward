import Link from "next/link";
import Image from "next/image";
import { Mail, MapPin, Phone } from "lucide-react";
import { NotifyForm } from "@/components/marketing/notify-form";
import { CONTACT_INFO, MISSION, SOCIAL_LINKS } from "@/lib/constants";

/**
 * The site footer. Short on purpose: only what the menu doesn't already
 * cover, plus what people look for at the bottom of a page. Phones get their
 * own layout (stacked, two-column links with full-size tap targets, contact
 * as three buttons); desktop is one band with three zones.
 */

// The same groups as the main menu, shortest path first.
const LINK_GROUPS = [
  {
    title: "Programs and courses",
    links: [
      { label: "Programs", href: "/programs" },
      { label: "Upcoming events", href: "/events" },
      { label: "Enroll", href: "/get-involved/enroll" },
      { label: "Learning Network: find a class", href: "/network#classes" },
      { label: "Proving Ground", href: "/proving-ground" },
      { label: "Marigold: IEP help", href: "/programs/marigold" },
    ],
  },
  {
    title: "For organizations",
    links: [
      { label: "Tech help", href: "/programs/tech-for-organizations" },
      { label: "Become a network partner", href: "/network/join-the-network" },
      { label: "Partner with us", href: "/get-involved/partner" },
      { label: "Our work", href: "/our-work" },
    ],
  },
  {
    title: "Get involved",
    links: [
      { label: "Donate", href: "/get-involved/donate" },
      { label: "Sponsor", href: "/get-involved/sponsor" },
      { label: "Volunteer", href: "/get-involved/volunteer" },
      { label: "For funders", href: "/for-funders" },
    ],
  },
] as const;

const SOCIALS = (["instagram", "linkedin", "facebook", "youtube"] as const).flatMap((key) => {
  const href = SOCIAL_LINKS[key];
  return href ? [{ key, href, label: key[0].toUpperCase() + key.slice(1) }] : [];
});

const TEL = `tel:+1${CONTACT_INFO.phone.replace(/\D/g, "")}`;
const MAP = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(CONTACT_INFO.address)}`;

// Text colors on midnight: #F5F7FC for headings, #B8C2DC for body (about
// 9:1), #9AA6C4 for the fine print (about 6.5:1). All pass WCAG AA.
const LINK = "text-[#B8C2DC] hover:text-[#F5F7FC] underline-offset-4 hover:underline";

export function FooterPremium() {
  const year = new Date().getFullYear();
  return (
    <footer className="border-t border-[#1B2D5C] bg-[#0F1E45] ff-dark">
      <div className="mx-auto max-w-6xl px-5 pb-4 pt-10 sm:px-6 lg:px-8 lg:pt-14">
        <div className="grid gap-7 md:grid-cols-[1.1fr_1.4fr_1.2fr] md:gap-10 lg:grid-cols-[1fr_2fr_1.1fr]">
          {/* Who we are */}
          <div>
            <Link href="/" className="inline-block" aria-label="Forever Forward home">
              <Image
                src="/images/brand/ff-logo-horizontal-dark-bg.svg"
                alt="Forever Forward"
                width={320}
                height={50}
                className="h-9 w-auto"
              />
            </Link>
            <p className="mt-4 hidden max-w-xs text-sm leading-relaxed text-[#B8C2DC] md:block">{MISSION.short}</p>
            <p className="mt-3 text-xs text-[#9AA6C4]">501(c)(3) nonprofit · EIN {CONTACT_INFO.ein}</p>
          </div>

          {/* Links: two columns on phones and tablets, three on wide screens */}
          <nav aria-label="Footer" className="grid grid-cols-2 gap-x-6 gap-y-6 lg:grid-cols-3">
            {LINK_GROUPS.map((g) => (
              <div key={g.title}>
                <h2 className="text-sm font-semibold text-[#F5F7FC]">{g.title}</h2>
                <ul className="mt-2">
                  {g.links.map((l) => (
                    <li key={l.href}>
                      <Link href={l.href} className={`${LINK} flex min-h-11 items-center text-sm md:min-h-9`}>
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>

          {/* Contact and newsletter */}
          <div>
            <h2 className="text-sm font-semibold text-[#F5F7FC]">Get in touch</h2>
            {/* Phones: three big buttons */}
            <ul className="mt-3 grid grid-cols-3 gap-2 md:hidden">
              {[
                { href: TEL, label: "Call", Icon: Phone },
                { href: `mailto:${CONTACT_INFO.email}`, label: "Email", Icon: Mail },
                { href: MAP, label: "Directions", Icon: MapPin, external: true },
              ].map(({ href, label, Icon, external }) => (
                <li key={label}>
                  <a
                    href={href}
                    {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                    className="flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl border border-[#33447A] text-xs font-semibold text-[#F5F7FC] hover:border-[#B8C2DC]"
                  >
                    <Icon className="h-4 w-4" aria-hidden />
                    {label}
                    {external && <span className="sr-only">(opens in a new tab)</span>}
                  </a>
                </li>
              ))}
            </ul>
            {/* Desktop: the details as text */}
            <ul className="mt-3 hidden space-y-1.5 text-sm md:block">
              <li>
                <a href={TEL} className={LINK}>
                  {CONTACT_INFO.phone}
                </a>
              </li>
              <li>
                <a href={`mailto:${CONTACT_INFO.email}`} className={`${LINK} break-all`}>
                  {CONTACT_INFO.email}
                </a>
              </li>
              <li>
                <a href={MAP} target="_blank" rel="noopener noreferrer" className={LINK}>
                  {CONTACT_INFO.address}
                  <span className="sr-only"> (map, opens in a new tab)</span>
                </a>
              </li>
            </ul>
            <div className="mt-5">
              <NotifyForm source="footer" light inline label="Program dates and event news, by email" button="Subscribe" />
            </div>
            {SOCIALS.length > 0 && (
              <ul className="mt-2 flex flex-wrap gap-x-4 text-sm">
                {SOCIALS.map((s) => (
                  <li key={s.key}>
                    <a href={s.href} target="_blank" rel="noopener noreferrer" className={`${LINK} inline-flex min-h-11 items-center`}>
                      {s.label}
                      <span className="sr-only"> (opens in a new tab)</span>
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* Legal line: wraps instead of clipping */}
        <div className="mt-6 flex flex-col gap-1 border-t border-[#1B2D5C] pt-4 text-xs text-[#9AA6C4] sm:flex-row sm:items-center sm:justify-between">
          <p>© {year} Forever Forward Foundation. Gifts are tax-deductible to the extent the law allows.</p>
          <ul className="flex flex-wrap gap-x-5">
            <li>
              <Link href="/about" className="inline-flex min-h-11 items-center hover:text-[#F5F7FC] sm:min-h-0">
                About
              </Link>
            </li>
            <li>
              <Link href="/accountability" className="inline-flex min-h-11 items-center hover:text-[#F5F7FC] sm:min-h-0">
                Accountability
              </Link>
            </li>
            <li>
              <Link href="/contact" className="inline-flex min-h-11 items-center hover:text-[#F5F7FC] sm:min-h-0">
                Contact
              </Link>
            </li>
            <li>
              <Link href="/privacy" className="inline-flex min-h-11 items-center hover:text-[#F5F7FC] sm:min-h-0">
                Privacy
              </Link>
            </li>
            <li>
              <Link href="/terms" className="inline-flex min-h-11 items-center hover:text-[#F5F7FC] sm:min-h-0">
                Terms
              </Link>
            </li>
            <li>
              <Link href="/accessibility" className="inline-flex min-h-11 items-center hover:text-[#F5F7FC] sm:min-h-0">
                Accessibility
              </Link>
            </li>
            <li>
              <Link href="/how-we-built-this" className="inline-flex min-h-11 items-center hover:text-[#F5F7FC] sm:min-h-0">
                How we built this
              </Link>
            </li>
            <li>
              <Link
                href="/network/forever-forward/sign-in"
                className="inline-flex min-h-11 items-center hover:text-[#F5F7FC] sm:min-h-0"
              >
                Sign in
              </Link>
            </li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
