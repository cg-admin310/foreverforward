import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { loadGivingList } from "@/lib/actions/giving-list";
import { GivingListDesk } from "./giving-list-desk";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Giving list" };

export default async function GivingListPage() {
  const { url, amounts } = await loadGivingList();
  return (
    <div className="max-w-4xl space-y-6 text-[#0F1E45]">
      <div>
        <Link href="/donations" className="inline-flex items-center gap-1 text-sm text-[var(--ff-muted)] hover:underline">
          <ArrowLeft className="h-4 w-4" /> Donations
        </Link>
        <h1 className="mt-1 text-2xl font-bold">Giving list</h1>
        <p className="text-sm text-[var(--ff-muted)]">One private page of everything a gift can pay for. It isn&apos;t on the site and nothing links to it. Send the link to anyone who asks what they can give toward.</p>
      </div>
      <GivingListDesk url={url} amounts={amounts} />
    </div>
  );
}
