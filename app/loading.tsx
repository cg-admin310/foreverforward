export default function Loading() {
  return (
    <div className="min-h-screen bg-[#F5F7FC] ff-light flex items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        {/* Animated Logo */}
        <div className="relative">
          <div className="w-16 h-16 rounded-xl bg-[#0F1E45] ff-dark flex items-center justify-center">
            <span className="text-2xl font-bold text-[var(--ff-accent)] animate-pulse">FF</span>
          </div>
          {/* Loading ring */}
          <div className="absolute -inset-2 rounded-2xl border-2 border-[#F2A93B]/30 animate-ping" />
        </div>

        {/* Loading text */}
        <div className="flex items-center gap-1">
          <span className="text-[var(--ff-muted)] font-medium">Loading</span>
          <span className="flex gap-1">
            <span className="w-1.5 h-1.5 bg-[#F2A93B] rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
            <span className="w-1.5 h-1.5 bg-[#F2A93B] rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
            <span className="w-1.5 h-1.5 bg-[#F2A93B] rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
          </span>
        </div>
      </div>
    </div>
  );
}
