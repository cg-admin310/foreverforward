import { listTeenWaitlist } from "@/lib/actions/teen-waitlist";
import { WaitlistView } from "./waitlist-view";

export const dynamic = "force-dynamic";
export const metadata = { title: "Teen waiting list" };

export default async function TeenWaitlistPage() {
  const res = await listTeenWaitlist();
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#0F1E45]">Teen waiting list</h1>
        <p className="mt-1 max-w-3xl text-[var(--ff-muted)]">
          Parents who asked on the Families page to hear when the next teen class opens. Anyone who unsubscribes drops off.
        </p>
      </div>
      {res.success ? (
        <WaitlistView waiting={res.data.waiting} told={res.data.told} />
      ) : (
        <p role="alert" className="rounded-xl border border-[#B42318]/30 bg-[#FEF3F2] px-4 py-3 text-sm text-[#B42318]">
          {res.error}
        </p>
      )}
    </div>
  );
}
