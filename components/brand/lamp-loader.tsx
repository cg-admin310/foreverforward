// The site's loading screen: the Forever Forward mark with its gold dot (the
// lamp) glowing, and a thin marigold bar. It fades in after a quarter second
// so quick page changes never flash it. Screen readers hear "Loading".
// Styles: .ff-loader, .ff-lamp-glow, .ff-lamp-bar in app/globals.css.

export function LampLoader({ fullScreen = false, label = "Loading" }: { fullScreen?: boolean; label?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`ff-loader flex items-center justify-center px-6 ${fullScreen ? "min-h-screen bg-[#F5F7FC] ff-light" : "min-h-[60vh]"}`}
    >
      <div className="flex flex-col items-center">
        <svg viewBox="0 0 100 100" width="72" height="72" aria-hidden className="overflow-visible">
          <defs>
            <radialGradient id="ff-lamp-halo">
              <stop offset="0" stopColor="#FFC85C" stopOpacity="0.9" />
              <stop offset="1" stopColor="#FFC85C" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="100" height="100" rx="22" fill="#0F1E45" />
          <path d="M26 22L74 22L74 37L42 37L42 48L58 48L58 63L42 63L42 78L26 78Z" fill="#F5F7FC" />
          <circle className="ff-lamp-glow" cx="70" cy="55.5" r="17" fill="url(#ff-lamp-halo)" />
          <circle cx="70" cy="55.5" r="7.5" fill="#F2A93B" />
        </svg>
        <div className="mt-6 h-1 w-28 overflow-hidden rounded-full bg-[#D5DBEA]" aria-hidden>
          <div className="ff-lamp-bar h-full w-2/5 rounded-full bg-[#F2A93B]" />
        </div>
        <span className="sr-only">{label}</span>
      </div>
    </div>
  );
}
