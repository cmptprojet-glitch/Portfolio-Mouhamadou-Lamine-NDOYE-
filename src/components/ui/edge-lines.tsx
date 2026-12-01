export function EdgeLines() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-10"
    >
      {/* Upper left decorative lines (2 lines) */}
      <div className="absolute left-0 top-[22%] flex flex-col items-start gap-2">
        <span className="h-px w-4 bg-neutral-900/[0.14] dark:bg-white/[0.14] sm:w-9 md:w-14" />
        <span className="h-px w-2 bg-neutral-900/[0.08] dark:bg-white/[0.08] sm:w-5 md:w-8" />
      </div>

      {/* Center left framing lines */}
      <div className="absolute left-0 top-1/2 flex -translate-y-1/2 flex-col items-start gap-3">
        <span className="h-px w-3 bg-neutral-900/[0.1] dark:bg-white/[0.1] sm:w-6 md:w-10 lg:w-14" />
        <span className="h-px w-6 bg-gradient-to-r from-neutral-900/25 via-neutral-900/10 to-transparent dark:from-white/25 dark:via-white/10 sm:w-14 md:w-24 lg:w-36 xl:w-48" />
        <span className="h-px w-3 bg-neutral-900/[0.1] dark:bg-white/[0.1] sm:w-6 md:w-10 lg:w-14" />
      </div>

      {/* Lower left decorative lines (2 lines) */}
      <div className="absolute bottom-[20%] left-0 flex flex-col items-start gap-2">
        <span className="h-px w-2 bg-neutral-900/[0.08] dark:bg-white/[0.08] sm:w-5 md:w-8" />
        <span className="h-px w-4 bg-neutral-900/[0.14] dark:bg-white/[0.14] sm:w-9 md:w-14" />
      </div>

      {/* Upper right decorative lines (2 lines) */}
      <div className="absolute right-0 top-[22%] flex flex-col items-end gap-2">
        <span className="h-px w-4 bg-neutral-900/[0.14] dark:bg-white/[0.14] sm:w-9 md:w-14" />
        <span className="h-px w-2 bg-neutral-900/[0.08] dark:bg-white/[0.08] sm:w-5 md:w-8" />
      </div>

      {/* Center right framing lines */}
      <div className="absolute right-0 top-1/2 flex -translate-y-1/2 flex-col items-end gap-3">
        <span className="h-px w-3 bg-neutral-900/[0.1] dark:bg-white/[0.1] sm:w-6 md:w-10 lg:w-14" />
        <span className="h-px w-6 bg-gradient-to-l from-neutral-900/25 via-neutral-900/10 to-transparent dark:from-white/25 dark:via-white/10 sm:w-14 md:w-24 lg:w-36 xl:w-48" />
        <span className="h-px w-3 bg-neutral-900/[0.1] dark:bg-white/[0.1] sm:w-6 md:w-10 lg:w-14" />
      </div>

      {/* Lower right decorative lines (2 lines) */}
      <div className="absolute bottom-[20%] right-0 flex flex-col items-end gap-2">
        <span className="h-px w-2 bg-neutral-900/[0.08] dark:bg-white/[0.08] sm:w-5 md:w-8" />
        <span className="h-px w-4 bg-neutral-900/[0.14] dark:bg-white/[0.14] sm:w-9 md:w-14" />
      </div>
    </div>
  );
}
