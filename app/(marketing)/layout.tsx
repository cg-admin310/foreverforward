import { Navbar } from "@/components/marketing/navbar";
import { FooterPremium } from "@/components/marketing/footer-premium";
import { AskTravis } from "@/components/travis/ask-travis";
import { CookieNotice } from "@/components/site/cookie-notice";
import { MotionProvider } from "@/components/marketing/motion-provider";

export default function MarketingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <MotionProvider>
      {/* First focusable element on every page. Styled in app/globals.css. */}
      <a href="#main" className="skip-link">
        Skip to main content
      </a>
      <Navbar />
      <main id="main" tabIndex={-1} className="flex-1 outline-none">
        {children}
      </main>
      <FooterPremium />
      <AskTravis />
      <CookieNotice />
    </MotionProvider>
  );
}
