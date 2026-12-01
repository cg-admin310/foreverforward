import { cache } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getPublishedEvents } from "@/lib/actions/events";

/** The next real event on the calendar, or null. Shared with the neighborhood's movie screen. */
export const getNextEvent = cache(async () => {
  const res = await getPublishedEvents();
  // getPublishedEvents puts the soonest upcoming event in `featured` (or the
  // latest past one when nothing is coming up, in which case it's also in
  // `past`).
  const data = res.success ? res.data : undefined;
  const featured = data?.featured ?? null;
  return featured && !data?.past.some((e) => e.id === featured.id) ? featured : null;
});

/** "What's next": the next real event on the calendar, or nothing at all. */
export async function WhatsNext() {
  const next = await getNextEvent();
  if (!next) return null;

  const when = new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: next.timezone || "America/Los_Angeles",
  }).format(new Date(next.start_datetime));
  const where = next.is_virtual ? "Online" : [next.venue_name, next.city].filter(Boolean).join(", ");

  return (
    <section aria-label="What's next" className="border-y border-[#1B2D5C] bg-[#0A1533] ff-dark">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <p className="text-[#F5F7FC]">
          <span className="mr-2 font-semibold text-[#FFC85C]">Next up</span>
          <span className="font-semibold">{next.title}</span>
          <span className="text-[#B8C2DC]">
            {" "}
            · <time dateTime={next.start_datetime}>{when}</time>
            {where ? ` · ${where}` : ""}
            {next.is_free ? " · Free" : ""}
          </span>
        </p>
        <Link
          href={`/events/${next.slug}`}
          className="inline-flex min-h-11 shrink-0 items-center gap-2 font-semibold text-[#F5F7FC] underline decoration-[#F2A93B] decoration-2 underline-offset-4"
        >
          Details and tickets<span className="sr-only">: {next.title}</span>
          <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
      </div>
    </section>
  );
}
