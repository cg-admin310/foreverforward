/** Shown while the site runs on Stripe test keys. */
export function TestBanner() {
  return (
    <p className="rounded-xl border border-[#F2A93B] bg-[#FEF4E2] ff-light px-4 py-3 text-sm text-[#0F1E45]">
      <strong>Stripe test mode.</strong> Test card gifts show here so you can try things out. They disappear once
      the live keys are in, and never count in reports or on the public site. Gifts you record by hand are real.
    </p>
  );
}
