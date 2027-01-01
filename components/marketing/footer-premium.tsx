import Link from "next/link";
import Image from "next/image";
import { Mail, MapPin, Phone } from "lucide-react";
import { NotifyForm } from "@/components/marketing/notify-form";
import { CONTACT_INFO, MISSION, SOCIAL_LINKS } from "@/lib/constants";

/**
 * The site footer. Kept short on purpose: it holds what people look
 * for at the bottom of a page (the main doors, how to reach us, the newsletter
 * and the legal links), plus the pages the short top menu leaves out.
 * Desktop: one band with four small link columns. Phones: twelve key links,
 * contact as three big buttons, then the newsletter.
 */

// Wide screens: four short columns, one for each kind of visitor.
const LINK_GROUPS = [
  {
    title: "Kids and families",
    links: [
      { label: "LULA", href: "/lula" },
      { label: "For grown-ups", href: "/lula/grown-ups" },
      { label: "Programs for kids", href: "/families" },
    ],
  },
  {
    title: "Adult classes",
    links: [
      { label: "Learning Network", href: "/network" },
      { label: "All courses", href: "/network/courses" },
      { label: "Coming home", href: "/reentry" },
      { label: "Events", href: "/events" },
    ],
  },
  {
    title: "For organizations",
    links: [
      { label: "Bring it to your site", href: "/experiences" },
      { label: "Teach our courses", href: "/network/join-the-network" },
      { label: "Tech help", href: "/programs/tech-for-organizations" },
      { label: "Our work", href: "/our-work" },
    ],
  },
  {
    title: "Get involved",
    links: [
      { label: "Donate", href: "/get-involved/donate" },
      { label: "Sponsor", href: "/get-involved/sponsor" },
      { label: "Give products", href: "/get-involved/give-products" },
      { label: "Volunteer", href: "/get-involved/volunteer" },
      { label: "Work with us", href: "/work-with-us" },
      { label: "For funders", href: "/for-funders" },
      { label: "Accountability", href: "/accountability" },
    ],
  },
] as const;

// Phones: the twelve doors people tap most, in two columns.
const PHONE_LINKS = [
  { label: "LULA for kids", href: "/lula" },
  { label: "For parents", href: "/families" },
  { label: "For adults", href: "/adults" },
  { label: "Events", href: "/events" },
  { label: "Donate", href: "/get-involved/donate" },
  { label: "For organizations", href: "/experiences" },
  { label: "Work with us", href: "/work-with-us" },
  { label: "Coming home", href: "/reentry" },
  { label: "For funders", href: "/for-funders" },
  { label: "Accountability", href: "/accountability" },
  { label: "About us", href: "/about" },
  { label: "Sign in", href: "/sign-in" },
] as const;

const LEGAL_LINKS = [
  { label: "Privacy", href: "/privacy" },
  { label: "Terms", href: "/terms" },
  { label: "Accessibility", href: "/accessibility" },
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
      <div className="mx-auto max-w-6xl px-5 pb-5 pt-10 sm:px-6 lg:px-8 lg:pt-12">
        <div className="grid grid-cols-1 gap-8 md:gap-10 lg:grid-cols-[auto_minmax(0,1fr)] lg:gap-x-20">
          {/* Who we are: its own row */}
          <div className="min-w-0 md:flex md:items-start md:justify-between md:gap-10 lg:col-span-2">
            <Link href="/" className="inline-block" aria-label="Forever Forward home">
              <Image
                src="/images/brand/ff-logo-horizontal-dark-bg.svg"
                alt="Forever Forward"
                width={320}
                height={50}
                className="h-9 w-auto"
              />
            </Link>
            <p className="mt-4 hidden max-w-md text-sm leading-relaxed text-[#B8C2DC] md:mt-1 md:block">{MISSION.short}</p>
          </div>

          {/* Links. Phones: twelve doors in two columns. Wider: four short columns. */}
          <nav aria-label="Footer">
            <ul className="grid grid-cols-2 gap-x-6 md:hidden">
              {PHONE_LINKS.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className={`${LINK} flex min-h-11 items-center text-[15px]`}>
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
            <div className="hidden gap-10 whitespace-nowrap md:flex">
              {LINK_GROUPS.map((g) => (
                <div key={g.title}>
                  <h2 className="text-sm font-semibold text-[#F5F7FC]">{g.title}</h2>
                  <ul className="mt-2 space-y-0.5">
                    {g.links.map((l) => (
                      <li key={l.href}>
                        <Link href={l.href} className={`${LINK} inline-flex min-h-9 items-center text-sm`}>
                          {l.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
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
            {/* Wider: the details as text */}
            <ul className="mt-2 hidden space-y-1 text-sm md:block">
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

        {/* Legal line */}
        <div className="mt-8 flex flex-col gap-2 border-t border-[#1B2D5C] pb-16 pt-4 text-xs text-[#9AA6C4] md:flex-row md:items-center md:justify-between">
          <p>
            © {year} Forever Forward Foundation, a 501(c)(3) nonprofit. EIN {CONTACT_INFO.ein}.
          </p>
          <ul className="flex flex-wrap gap-x-5">
            {LEGAL_LINKS.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="inline-flex min-h-11 items-center hover:text-[#F5F7FC] md:min-h-0">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}
