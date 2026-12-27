"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence, useScroll, useTransform } from "framer-motion";
import {
  ChevronDown,
  Heart,
  Users,
  ArrowRight,
  LogIn,
  Landmark,
  Award,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { timing } from "@/lib/animations";

type NavLink = {
  label: string;
  href?: string;
  /** One line at the top of the dropdown that says what this menu is. */
  intro?: string;
  dropdown?: { href: string; label: string; description: string }[];
  /** Links in the dropdown's bottom row. The first is the "see everything" link. */
  footerLinks?: { href: string; label: string }[];
  /** Open the desktop dropdown from the right edge (for the last menus). */
  alignRight?: boolean;
};

// The sign-in page for learners in a Learning Network class.
const SIGN_IN_HREF = "/network/forever-forward/sign-in";

// Six top-level choices, each a clear group. Programs are the in-person,
// get-together side; every course lives in the Learning Network, so the two
// menus never share an item.
const navLinks: NavLink[] = [
  {
    label: "Programs",
    intro: "Events, workshops, field trips and family tools. In person, and free for the people in them.",
    dropdown: [
      { href: "/events", label: "Making Moments", description: "Movie nights, Crown Work hair days, outings and takeovers" },
      { href: "/programs/stories-from-my-future", label: "Stories from My Future", description: "Kids 6 to 12 write a story and 3D-print the hero" },
      { href: "/programs/future-tech", label: "Future Tech", description: "AI, robots, 3D printing and space, hands-on, every age" },
      { href: "/programs/marigold", label: "Marigold", description: "Free help reading your child's IEP" },
      { href: "/programs/commonground", label: "CommonGround", description: "A calmer co-parenting app" },
    ],
    footerLinks: [
      { href: "/programs", label: "See all programs" },
      { href: "/get-involved/enroll", label: "Enroll" },
    ],
  },
  {
    label: "Learning Network",
    intro: "Every Forever Forward course: classes with a real instructor, plus short self-paced courses for members.",
    dropdown: [
      { href: "/network#upcoming", label: "Coming up", description: "The next classes we're opening enrollment for" },
      { href: "/network/courses/father-forward-project", label: "The Father Forward Project", description: "For fathers and other adults" },
      { href: "/network/courses/tech-ready-youth", label: "Tech Ready Youth", description: "For teens 13 to 18" },
      { href: "/proving-ground", label: "Proving Ground", description: "Job simulators for tech and the trades" },
    ],
    footerLinks: [
      { href: "/network/courses", label: "All courses" },
      { href: "/network#join", label: "Join the network" },
    ],
  },
  {
    label: "For organizations",
    intro: "For nonprofits, churches, schools, community groups and small businesses.",
    dropdown: [
      { href: "/network/join-the-network", label: "Teach our courses", description: "Join the Learning Network and get your team trained" },
      { href: "/programs/tech-for-organizations", label: "Tech help", description: "IT and AI help, built with your team" },
      { href: "/get-involved/partner", label: "Partner with us", description: "Host a program, a session or an event" },
    ],
  },
  { href: "/lula", label: "Lula" },
  { href: "/events", label: "Events" },
  {
    label: "About",
    alignRight: true,
    dropdown: [
      { href: "/about", label: "Our story", description: "Who we are, how we started, and why" },
      { href: "/our-work", label: "Our work", description: "What we've built with LA organizations" },
      { href: "/accountability", label: "Accountability", description: "How we run, spend and keep people safe" },
      { href: "/contact", label: "Contact", description: "Call, email or visit" },
    ],
  },
];

// Keys for the desktop dropdowns: each menu's label, plus the Get involved
// button. The mobile accordions reuse the menu labels for their open state.
const GET_INVOLVED_KEY = "get-involved";
const slug = (key: string) => key.toLowerCase().replace(/\s+/g, "-");
const desktopMenuId = (key: string) => `nav-menu-${slug(key)}`;
const mobileSectionId = (key: string) => `mobile-nav-${slug(key)}`;
const MOBILE_MENU_ID = "mobile-menu";

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

const getInvolvedLinks = [
  {
    href: "/get-started",
    label: "Get started",
    icon: ArrowRight,
    description: "Join a class or talk to someone",
    color: "text-[var(--ff-accent)]",
  },
  {
    href: "/get-involved/donate",
    label: "Donate",
    icon: Heart,
    description: "Any amount, any time",
    color: "text-rose-400",
  },
  {
    href: "/get-involved/sponsor",
    label: "Sponsor",
    icon: Award,
    description: "Fund a seat or a class",
    color: "text-amber-300",
  },
  {
    href: "/get-involved/volunteer",
    label: "Volunteer",
    icon: Users,
    description: "Give your time",
    color: "text-sky-400",
  },
  {
    href: "/for-funders",
    label: "For funders",
    icon: Landmark,
    description: "The payoff, outcomes, accountability",
    color: "text-[var(--ff-accent)]",
  },
];

// Animation variants
const logoVariants = {
  hidden: { opacity: 0, x: -20 },
  visible: {
    opacity: 1,
    x: 0,
    transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] as const }
  }
};

const navItemVariants = {
  hidden: { opacity: 0, y: -10 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.4,
      delay: 0.1 + i * 0.05,
      ease: [0.16, 1, 0.3, 1] as const
    }
  })
};

const dropdownVariants = {
  hidden: { opacity: 0, y: 15, scale: 0.95 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      duration: 0.25,
      ease: [0.16, 1, 0.3, 1] as const
    }
  },
  exit: {
    opacity: 0,
    y: 10,
    scale: 0.98,
    transition: { duration: 0.15 }
  }
};

const dropdownItemVariants = {
  hidden: { opacity: 0, x: -10 },
  visible: (i: number) => ({
    opacity: 1,
    x: 0,
    transition: {
      duration: 0.25,
      delay: i * 0.03,
      ease: [0.16, 1, 0.3, 1] as const
    }
  })
};

const mobileMenuVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { duration: 0.3 }
  },
  exit: {
    opacity: 0,
    transition: { duration: 0.2, delay: 0.2 }
  }
};

const mobileNavItemVariants = {
  hidden: { opacity: 0, x: -30 },
  visible: (i: number) => ({
    opacity: 1,
    x: 0,
    transition: {
      duration: 0.4,
      delay: 0.1 + i * 0.06,
      ease: [0.16, 1, 0.3, 1] as const
    }
  }),
  exit: (i: number) => ({
    opacity: 0,
    x: -20,
    transition: {
      duration: 0.2,
      delay: i * 0.02
    }
  })
};

// Animated underline component
function AnimatedUnderline({ isActive }: { isActive: boolean }) {
  return (
    <motion.div
      className="absolute -bottom-1 left-0 right-0 h-0.5 bg-gradient-to-r from-[#F2A93B] to-[#FFC85C]"
      initial={false}
      animate={{
        scaleX: isActive ? 1 : 0,
        opacity: isActive ? 1 : 0
      }}
      transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] as const }}
      style={{ originX: 0.5 }}
    />
  );
}

// Glowing button component
function GlowButton({ children, className, type = "button", ...props }: React.ComponentProps<"button">) {
  return (
    <button
      type={type}
      className={cn(
        "relative group px-5 py-2.5 rounded-lg font-semibold text-sm",
        "bg-gradient-to-r from-[#F2A93B] to-[#FFC85C] text-[#0F1E45]",
        "transition-all duration-300",
        "hover:shadow-[0_0_25px_rgba(242,169,59,0.4)]",
        "active:scale-[0.98]",
        className
      )}
      {...props}
    >
      {/* Animated glow ring */}
      <span className="absolute inset-0 rounded-lg bg-gradient-to-r from-[#F2A93B] to-[#FFC85C] opacity-0 group-hover:opacity-100 blur-md transition-opacity duration-300 -z-10" />

      {/* Shine effect */}
      <span className="absolute inset-0 rounded-lg overflow-hidden">
        <span className="absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-700 bg-gradient-to-r from-transparent via-white/30 to-transparent skew-x-12" />
      </span>

      <span className="relative flex items-center gap-1.5 whitespace-nowrap">
        {children}
      </span>
    </button>
  );
}

export function Navbar() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const pathname = usePathname();
  const headerRef = useRef<HTMLElement>(null);
  const mobileToggleRef = useRef<HTMLButtonElement>(null);
  const mobileMenuRef = useRef<HTMLDivElement>(null);
  // Desktop dropdown triggers and their wrappers, keyed by dropdown key.
  const triggerRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const dropdownRefs = useRef<Record<string, HTMLDivElement | null>>({});
  // True when the open dropdown was opened by mouse hover, so the click that
  // usually follows doesn't immediately toggle it shut.
  const hoverOpenedRef = useRef(false);

  // Scroll-based opacity for glassmorphism
  const { scrollY } = useScroll();
  const headerBg = useTransform(
    scrollY,
    [0, 100],
    ["rgba(15, 30, 69, 0.7)", "rgba(15, 30, 69, 0.95)"]
  );
  const headerBlur = useTransform(scrollY, [0, 100], [8, 16]);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 10);
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Close menus when the route changes (adjusting state during render, the
  // React-recommended alternative to a setState-in-effect).
  const [lastPathname, setLastPathname] = useState(pathname);
  if (pathname !== lastPathname) {
    setLastPathname(pathname);
    setIsMobileMenuOpen(false);
    setOpenDropdown(null);
  }

  // Prevent body scroll when mobile menu is open
  useEffect(() => {
    if (isMobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isMobileMenuOpen]);

  // Desktop dropdowns: Escape closes the open one (hover- or click-opened) and,
  // if focus was inside it, hands focus back to its trigger.
  useEffect(() => {
    if (!openDropdown || isMobileMenuOpen) return;
    const key = openDropdown;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      const wrapper = dropdownRefs.current[key];
      const focusWasInside = !!wrapper && wrapper.contains(document.activeElement);
      hoverOpenedRef.current = false;
      setOpenDropdown(null);
      if (focusWasInside) triggerRefs.current[key]?.focus();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [openDropdown, isMobileMenuOpen]);

  // Mobile menu as a modal dialog: focus moves to the first link, Tab cycles
  // between the toggle and the menu, Escape closes and returns focus to the
  // toggle, and the page behind (skip link, main, footer) is inert.
  useEffect(() => {
    if (!isMobileMenuOpen) return;
    const menu = mobileMenuRef.current;
    const toggle = mobileToggleRef.current;
    const header = headerRef.current;
    if (!menu || !toggle) return;

    const inerted: HTMLElement[] = [];
    const parent = header?.parentElement;
    if (parent) {
      for (const el of Array.from(parent.children)) {
        if (!(el instanceof HTMLElement) || el === header || el === menu) continue;
        const isPageContent =
          el.tagName === "MAIN" || el.tagName === "FOOTER" || el.classList.contains("skip-link");
        if (isPageContent && !el.inert) {
          el.inert = true;
          inerted.push(el);
        }
      }
    }

    const focusables = () => [
      toggle,
      ...Array.from(menu.querySelectorAll<HTMLElement>(FOCUSABLE)),
    ];
    focusables()[1]?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setIsMobileMenuOpen(false);
        toggle.focus();
        return;
      }
      if (e.key !== "Tab") return;
      const items = focusables();
      const first = items[0];
      const last = items[items.length - 1];
      const index = items.indexOf(document.activeElement as HTMLElement);
      if (index === -1) {
        e.preventDefault();
        (items[1] ?? first).focus();
      } else if (e.shiftKey && index === 0) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && index === items.length - 1) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      for (const el of inerted) el.inert = false;
    };
  }, [isMobileMenuOpen]);

  const isActive = (href: string) => pathname === href || pathname.startsWith(href + "/");

  // Desktop dropdown behavior shared by the menus and Get involved.
  const toggleDropdown = (key: string, e: React.MouseEvent) => {
    // A mouse click on a menu that hover just opened keeps it open. Keyboard
    // activation (Enter/Space) reports detail 0 and always toggles.
    if (e.detail > 0 && hoverOpenedRef.current && openDropdown === key) {
      hoverOpenedRef.current = false;
      return;
    }
    hoverOpenedRef.current = false;
    setOpenDropdown(openDropdown === key ? null : key);
  };

  const dropdownWrapperProps = (key: string) => ({
    ref: (el: HTMLDivElement | null) => {
      dropdownRefs.current[key] = el;
    },
    onPointerEnter: (e: React.PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      if (openDropdown !== key) hoverOpenedRef.current = true;
      setOpenDropdown(key);
    },
    onPointerLeave: (e: React.PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      hoverOpenedRef.current = false;
      setOpenDropdown((current) => (current === key ? null : current));
    },
    // Close when keyboard focus moves somewhere outside this dropdown.
    onBlur: (e: React.FocusEvent<HTMLDivElement>) => {
      const next = e.relatedTarget as Node | null;
      if (next && e.currentTarget.contains(next)) return;
      hoverOpenedRef.current = false;
      setOpenDropdown((current) => (current === key ? null : current));
    },
  });

  const closeMobileMenu = () => {
    setIsMobileMenuOpen(false);
  };

  return (
    <>
      <motion.header
        ref={headerRef}
        className={cn(
          "fixed top-0 left-0 right-0 z-50 transition-shadow duration-300 ff-dark",
          isScrolled && "shadow-[0_4px_30px_rgba(0,0,0,0.3)]"
        )}
        style={{
          backgroundColor: headerBg,
          backdropFilter: `blur(${headerBlur.get()}px)`,
          WebkitBackdropFilter: `blur(${headerBlur.get()}px)`,
        }}
        initial={{ y: -100 }}
        animate={{ y: 0 }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
      >
        {/* Gold accent line */}
        <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-[#F2A93B]/30 to-transparent" />

        <nav aria-label="Main" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 lg:h-20">
            {/* Animated Logo */}
            <motion.div
              variants={logoVariants}
              initial="hidden"
              animate="visible"
            >
              <Link
                href="/"
                className="flex items-center shrink-0 group relative"
              >
                <motion.div
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  transition={timing.spring.snappy}
                >
                  <Image
                    src="/images/brand/ff-logo-horizontal-dark-bg.svg"
                    alt="Forever Forward"
                    width={180}
                    height={40}
                    className="h-8 xl:h-10 w-auto"
                    priority
                  />
                </motion.div>
                {/* Subtle glow on hover */}
                <div className="absolute inset-0 bg-[#F2A93B]/0 group-hover:bg-[#F2A93B]/5 rounded-lg blur-xl transition-all duration-300" />
              </Link>
            </motion.div>

            {/* Desktop Navigation */}
            <div className="hidden lg:flex items-center gap-1">
              {navLinks.map((link, index) => (
                <motion.div
                  key={link.label}
                  className="relative"
                  variants={navItemVariants}
                  initial="hidden"
                  animate="visible"
                  custom={index}
                  {...(link.dropdown ? dropdownWrapperProps(link.label) : {})}
                >
                  {link.dropdown ? (
                    <>
                      <button
                        type="button"
                        ref={(el) => {
                          triggerRefs.current[link.label] = el;
                        }}
                        aria-expanded={openDropdown === link.label}
                        aria-controls={desktopMenuId(link.label)}
                        onClick={(e) => toggleDropdown(link.label, e)}
                        className={cn(
                          "relative flex items-center gap-1 px-2.5 xl:px-4 py-2 text-sm font-medium whitespace-nowrap transition-colors",
                          openDropdown === link.label
                            ? "text-[var(--ff-accent)]"
                            : "text-white/90 hover:text-white"
                        )}
                      >
                        {link.label}
                        <motion.span
                          aria-hidden
                          animate={{ rotate: openDropdown === link.label ? 180 : 0 }}
                          transition={{ duration: 0.2 }}
                        >
                          <ChevronDown className="h-4 w-4" />
                        </motion.span>
                        <AnimatedUnderline isActive={openDropdown === link.label} />
                      </button>

                      <AnimatePresence>
                        {openDropdown === link.label && (
                          <motion.div
                            id={desktopMenuId(link.label)}
                            variants={dropdownVariants}
                            initial="hidden"
                            animate="visible"
                            exit="exit"
                            className={cn(
                              "absolute top-full mt-2 w-[22rem]",
                              link.alignRight ? "right-0 origin-top-right" : "left-0 origin-top"
                            )}
                          >
                            {/* Dropdown card with glassmorphism */}
                            <div className="relative bg-white/95 ff-light backdrop-blur-xl rounded-2xl shadow-2xl shadow-black/20 border border-white/20 overflow-hidden">
                              {/* Gradient accent at top */}
                              <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#F2A93B] via-[#FFC85C] to-[#F2A93B]" />

                              {link.intro && <p className="px-6 pt-5 pb-1 text-xs leading-relaxed text-[var(--ff-muted)]">{link.intro}</p>}
                              <ul className="p-3">
                                {link.dropdown.map((item, i) => (
                                  <motion.li
                                    key={item.href}
                                    variants={dropdownItemVariants}
                                    initial="hidden"
                                    animate="visible"
                                    custom={i}
                                  >
                                    <Link
                                      href={item.href}
                                      aria-current={isActive(item.href) ? "page" : undefined}
                                      className={cn(
                                        "group block px-4 py-2.5 rounded-xl transition-all duration-200",
                                        isActive(item.href)
                                          ? "bg-gradient-to-r from-[#FEF4E2] to-[#E8EEFB]"
                                          : "hover:bg-[#ECEFF7]"
                                      )}
                                    >
                                      <div className="flex items-center justify-between">
                                        <span className="font-semibold text-[#0F1E45] group-hover:text-[var(--ff-accent)] transition-colors">
                                          {item.label}
                                        </span>
                                        <ArrowRight aria-hidden className="h-4 w-4 text-[var(--ff-accent)] opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-200" />
                                      </div>
                                      <span className="block text-sm text-[var(--ff-muted)] mt-0.5">
                                        {item.description}
                                      </span>
                                    </Link>
                                  </motion.li>
                                ))}
                              </ul>

                              {link.footerLinks && (
                                <div className="flex border-t border-[#CBD2E3]">
                                  {link.footerLinks.map((f, i) => (
                                    <Link
                                      key={f.href}
                                      href={f.href}
                                      aria-current={isActive(f.href) ? "page" : undefined}
                                      className={cn(
                                        "group flex flex-1 items-center justify-between gap-2 px-6 py-3 text-sm font-semibold transition-colors",
                                        i === 0
                                          ? "text-[var(--ff-secondary)] hover:bg-[#E8EEFB]"
                                          : "border-l border-[#CBD2E3] bg-[#FEF4E2] text-[#0F1E45] hover:bg-[#FCE6BF]"
                                      )}
                                    >
                                      <span>{f.label}</span>
                                      <ArrowRight aria-hidden className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                                    </Link>
                                  ))}
                                </div>
                              )}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </>
                  ) : (
                    <Link
                      href={link.href!}
                      aria-current={isActive(link.href!) ? "page" : undefined}
                      className={cn(
                        "relative px-2.5 xl:px-4 py-2 text-sm font-medium whitespace-nowrap transition-colors",
                        isActive(link.href!)
                          ? "text-[var(--ff-accent)]"
                          : "text-white/90 hover:text-white"
                      )}
                    >
                      {link.label}
                      <AnimatedUnderline isActive={isActive(link.href!)} />
                    </Link>
                  )}
                </motion.div>
              ))}
            </div>

            {/* Sign in + Get involved (Desktop) */}
            <div className="hidden lg:flex items-center gap-2">
              <motion.div
                variants={navItemVariants}
                initial="hidden"
                animate="visible"
                custom={navLinks.length}
              >
                {/* Learners in a Learning Network class sign in here. */}
                <Link
                  href={SIGN_IN_HREF}
                  aria-current={isActive(SIGN_IN_HREF) ? "page" : undefined}
                  className={cn(
                    "relative inline-flex items-center gap-1.5 px-2.5 xl:px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors",
                    isActive(SIGN_IN_HREF)
                      ? "text-[var(--ff-accent)]"
                      : "text-white/75 hover:text-white"
                  )}
                >
                  <LogIn className="hidden xl:block h-4 w-4" aria-hidden />
                  <span>Sign in</span>
                  <AnimatedUnderline isActive={isActive(SIGN_IN_HREF)} />
                </Link>
              </motion.div>

              <motion.div
                className="relative"
                variants={navItemVariants}
                initial="hidden"
                animate="visible"
                custom={navLinks.length + 1}
                {...dropdownWrapperProps(GET_INVOLVED_KEY)}
              >
                <GlowButton
                  ref={(el) => {
                    triggerRefs.current[GET_INVOLVED_KEY] = el;
                  }}
                  aria-expanded={openDropdown === GET_INVOLVED_KEY}
                  aria-controls={desktopMenuId(GET_INVOLVED_KEY)}
                  onClick={(e) => toggleDropdown(GET_INVOLVED_KEY, e)}
                >
                  Get involved
                  <motion.span
                    aria-hidden
                    animate={{ rotate: openDropdown === GET_INVOLVED_KEY ? 180 : 0 }}
                    transition={{ duration: 0.2 }}
                  >
                    <ChevronDown className="h-4 w-4" />
                  </motion.span>
                </GlowButton>

                <AnimatePresence>
                  {openDropdown === GET_INVOLVED_KEY && (
                    <motion.div
                      id={desktopMenuId(GET_INVOLVED_KEY)}
                      variants={dropdownVariants}
                      initial="hidden"
                      animate="visible"
                      exit="exit"
                      className="absolute top-full right-0 mt-2 w-72 origin-top-right"
                    >
                      <div className="relative bg-white/95 ff-light backdrop-blur-xl rounded-2xl shadow-2xl shadow-black/20 border border-white/20 overflow-hidden">
                        {/* Gradient accent */}
                        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#F2A93B] via-[#2B4C9B] to-[#F2A93B]" />

                        <ul className="p-3">
                          {getInvolvedLinks.map((item, i) => (
                            <motion.li
                              key={item.href}
                              variants={dropdownItemVariants}
                              initial="hidden"
                              animate="visible"
                              custom={i}
                            >
                              <Link
                                href={item.href}
                                aria-current={isActive(item.href) ? "page" : undefined}
                                className={cn(
                                  "group flex items-start gap-3 px-4 py-3 rounded-xl transition-all duration-200",
                                  isActive(item.href)
                                    ? "bg-gradient-to-r from-[#FEF4E2] to-[#E8EEFB]"
                                    : "hover:bg-[#ECEFF7]"
                                )}
                              >
                                <div className={cn(
                                  "p-2 rounded-lg bg-gradient-to-br from-[#0F1E45] to-[#1B2D5C]",
                                  "group-hover:scale-110 transition-transform duration-200"
                                )}>
                                  <item.icon aria-hidden className={cn("h-5 w-5", item.color)} />
                                </div>
                                <div className="flex-1">
                                  <div className="flex items-center justify-between">
                                    <span className="font-semibold text-[#0F1E45] group-hover:text-[var(--ff-accent)] transition-colors">
                                      {item.label}
                                    </span>
                                    <ArrowRight aria-hidden className="h-4 w-4 text-[var(--ff-accent)] opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-200" />
                                  </div>
                                  <span className="block text-sm text-[var(--ff-muted)]">
                                    {item.description}
                                  </span>
                                </div>
                              </Link>
                            </motion.li>
                          ))}
                        </ul>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            </div>

            {/* Mobile Menu Button */}
            <motion.button
              ref={mobileToggleRef}
              type="button"
              className="lg:hidden relative p-2 rounded-lg"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              aria-label={isMobileMenuOpen ? "Close menu" : "Open menu"}
              aria-expanded={isMobileMenuOpen}
              aria-controls={MOBILE_MENU_ID}
              whileTap={{ scale: 0.9 }}
              variants={navItemVariants}
              initial="hidden"
              animate="visible"
              custom={0}
            >
              <div className="relative w-6 h-6" aria-hidden>
                <motion.span
                  className="absolute top-1 left-0 w-6 h-0.5 bg-[#F2A93B] rounded-full"
                  animate={isMobileMenuOpen
                    ? { rotate: 45, y: 7 }
                    : { rotate: 0, y: 0 }
                  }
                  transition={{ duration: 0.2 }}
                />
                <motion.span
                  className="absolute top-3 left-0 w-6 h-0.5 bg-[#F2A93B] rounded-full"
                  animate={isMobileMenuOpen
                    ? { opacity: 0, x: -10 }
                    : { opacity: 1, x: 0 }
                  }
                  transition={{ duration: 0.2 }}
                />
                <motion.span
                  className="absolute top-5 left-0 w-6 h-0.5 bg-[#F2A93B] rounded-full"
                  animate={isMobileMenuOpen
                    ? { rotate: -45, y: -7 }
                    : { rotate: 0, y: 0 }
                  }
                  transition={{ duration: 0.2 }}
                />
              </div>
            </motion.button>
          </div>
        </nav>
      </motion.header>

      {/* Full-Screen Mobile Menu Overlay (a modal dialog; see the effect above) */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            ref={mobileMenuRef}
            id={MOBILE_MENU_ID}
            role="dialog"
            aria-modal="true"
            aria-label="Site menu"
            className="fixed inset-0 z-40 lg:hidden"
            variants={mobileMenuVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
          >
            {/* Backdrop */}
            <motion.div
              className="absolute inset-0 bg-[#0F1E45] ff-dark"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            />

            {/* Decorative elements */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden>
              {/* Gradient orbs */}
              <div className="absolute -top-32 -right-32 w-64 h-64 bg-[#F2A93B]/10 rounded-full blur-3xl" />
              <div className="absolute -bottom-32 -left-32 w-64 h-64 bg-[#2B4C9B]/10 rounded-full blur-3xl" />

              {/* Grid pattern */}
              <div className="absolute inset-0 opacity-[0.03]"
                style={{
                  backgroundImage: `
                    linear-gradient(to right, #F2A93B 1px, transparent 1px),
                    linear-gradient(to bottom, #F2A93B 1px, transparent 1px)
                  `,
                  backgroundSize: '40px 40px'
                }}
              />
            </div>

            {/* Menu Content */}
            <div className="relative h-full flex flex-col pt-20 pb-8 px-6 overflow-y-auto">
              {/* Main Navigation */}
              <nav aria-label="Main" className="flex-1 space-y-2">
                {navLinks.map((link, index) => (
                  <motion.div
                    key={link.label}
                    variants={mobileNavItemVariants}
                    initial="hidden"
                    animate="visible"
                    exit="exit"
                    custom={index}
                  >
                    {link.dropdown ? (
                      <div>
                        <button
                          type="button"
                          aria-expanded={openDropdown === link.label}
                          aria-controls={mobileSectionId(link.label)}
                          onClick={() =>
                            setOpenDropdown(
                              openDropdown === link.label ? null : link.label
                            )
                          }
                          className="flex items-center justify-between w-full py-4 text-xl font-semibold text-white"
                        >
                          {link.label}
                          <motion.span
                            aria-hidden
                            animate={{ rotate: openDropdown === link.label ? 180 : 0 }}
                            transition={{ duration: 0.2 }}
                          >
                            <ChevronDown className="h-6 w-6 text-[var(--ff-accent)]" />
                          </motion.span>
                        </button>

                        <AnimatePresence>
                          {openDropdown === link.label && (
                            <motion.div
                              id={mobileSectionId(link.label)}
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: "auto" }}
                              exit={{ opacity: 0, height: 0 }}
                              transition={{ duration: 0.25 }}
                              className="overflow-hidden"
                            >
                              {link.intro && <p className="pb-2 pl-4 text-sm text-white/55">{link.intro}</p>}
                              <ul className="pl-4 pb-4 space-y-1 border-l-2 border-[#F2A93B]/30">
                                {link.dropdown.map((item, i) => (
                                  <motion.li
                                    key={item.href}
                                    initial={{ opacity: 0, x: -10 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ delay: i * 0.03 }}
                                  >
                                    <Link
                                      href={item.href}
                                      onClick={closeMobileMenu}
                                      aria-current={isActive(item.href) ? "page" : undefined}
                                      className={cn(
                                        "block py-3 px-4 rounded-lg transition-all",
                                        isActive(item.href)
                                          ? "bg-[#F2A93B]/10 text-[var(--ff-accent)]"
                                          : "text-white/70 hover:text-white hover:bg-white/5"
                                      )}
                                    >
                                      <span className="font-medium">{item.label}</span>
                                      <span className="block text-sm text-white/50 mt-0.5">
                                        {item.description}
                                      </span>
                                    </Link>
                                  </motion.li>
                                ))}
                                {link.footerLinks?.map((f) => (
                                  <li key={f.href}>
                                    <Link
                                      href={f.href}
                                      onClick={closeMobileMenu}
                                      aria-current={isActive(f.href) ? "page" : undefined}
                                      className="flex items-center gap-2 py-3 px-4 text-[var(--ff-accent)] font-semibold"
                                    >
                                      {f.label}
                                      <ArrowRight aria-hidden className="h-4 w-4" />
                                    </Link>
                                  </li>
                                ))}
                              </ul>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    ) : (
                      <Link
                        href={link.href!}
                        onClick={closeMobileMenu}
                        aria-current={isActive(link.href!) ? "page" : undefined}
                        className={cn(
                          "block py-4 text-xl font-semibold transition-colors",
                          isActive(link.href!)
                            ? "text-[var(--ff-accent)]"
                            : "text-white hover:text-[var(--ff-accent)]"
                        )}
                      >
                        {link.label}
                      </Link>
                    )}
                  </motion.div>
                ))}
              </nav>

              {/* Get involved section (Mobile) */}
              <motion.div
                className="pt-6 mt-6 border-t border-white/10"
                variants={mobileNavItemVariants}
                initial="hidden"
                animate="visible"
                exit="exit"
                custom={navLinks.length}
              >
                <h2 className="text-sm font-semibold text-[var(--ff-accent)] mb-4">
                  Get involved
                </h2>

                <div className="grid grid-cols-2 gap-3">
                  {getInvolvedLinks.map((item, i) => (
                    <motion.div
                      key={item.href}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.3 + i * 0.05 }}
                    >
                      <Link
                        href={item.href}
                        onClick={closeMobileMenu}
                        aria-current={isActive(item.href) ? "page" : undefined}
                        className={cn(
                          "flex flex-col items-center gap-2 py-4 px-3 rounded-xl",
                          "bg-gradient-to-b from-white/10 to-white/5 border border-white/10",
                          "hover:border-[#F2A93B]/30 hover:bg-white/10",
                          "transition-all duration-200 group"
                        )}
                      >
                        <div className={cn(
                          "p-2 rounded-lg bg-[#0F1E45] ff-dark",
                          "group-hover:scale-110 transition-transform duration-200"
                        )}>
                          <item.icon aria-hidden className={cn("h-5 w-5", item.color)} />
                        </div>
                        <span className="font-semibold text-white text-sm">
                          {item.label}
                        </span>
                      </Link>
                    </motion.div>
                  ))}
                </div>
              </motion.div>

              {/* Sign in (Mobile) */}
              <motion.div
                className="mt-4"
                variants={mobileNavItemVariants}
                initial="hidden"
                animate="visible"
                exit="exit"
                custom={navLinks.length + 1}
              >
                <Link href="/get-started" onClick={closeMobileMenu} className="mb-3 flex w-full items-center justify-center rounded-xl bg-[#F2A93B] px-4 py-3.5 font-semibold text-[#0F1E45]">
                  Get started
                </Link>
                <Link
                  href={SIGN_IN_HREF}
                  onClick={closeMobileMenu}
                  aria-current={isActive(SIGN_IN_HREF) ? "page" : undefined}
                  className={cn(
                    "flex items-center justify-center gap-2 w-full py-3.5 px-4 rounded-xl border font-semibold transition-colors",
                    isActive(SIGN_IN_HREF)
                      ? "border-[#F2A93B]/60 text-[var(--ff-accent)] bg-[#F2A93B]/10"
                      : "border-white/15 text-white hover:border-[#F2A93B]/50 hover:text-[var(--ff-accent)]"
                  )}
                >
                  <LogIn className="h-5 w-5" aria-hidden />
                  Sign in
                </Link>
                <p className="mt-2 text-center text-xs text-white/45">
                  For learners in a Learning Network class
                </p>
              </motion.div>

              {/* Contact Info */}
              <motion.div
                className="mt-8 pt-6 border-t border-white/10 text-center"
                variants={mobileNavItemVariants}
                initial="hidden"
                animate="visible"
                exit="exit"
                custom={navLinks.length + 2}
              >
                <p className="text-white/50 text-sm">Need help?</p>
                <a
                  href="tel:+13239707083"
                  className="text-[var(--ff-accent)] font-semibold hover:underline"
                >
                  (323) 970-7083
                </a>
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
