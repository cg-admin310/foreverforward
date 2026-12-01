"use client";

import { Fragment, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, FileText } from "lucide-react";
import {
  deleteVersion,
  getVersionText,
  setVersionBlocked,
  type VersionRow,
  type VersionsOverview,
} from "@/lib/actions/network/versions";
import { Markdown } from "@/components/network/markdown";
import { Button, EmptyState, Notice, PageHeader, Panel, Pill } from "@/components/network/ui";

const linkClass =
  "inline-flex items-center gap-1.5 rounded-lg border border-[#C2CADD] bg-white ff-light px-3 py-1.5 text-sm font-semibold text-[#0F1E45] hover:border-[#0F1E45]/50";

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export function VersionsReview({ overview, error }: { overview: VersionsOverview | null; error: string | null }) {
  const router = useRouter();
  const [openId, setOpenId] = useState<string | null>(null);
  const [texts, setTexts] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<{ id: string; action: "read" | "block" | "delete" } | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: "good" | "bad"; text: string } | null>(null);

  const read = async (row: VersionRow) => {
    if (openId === row.id) {
      setOpenId(null);
      return;
    }
    if (texts[row.id] !== undefined) {
      setOpenId(row.id);
      return;
    }
    setBusy({ id: row.id, action: "read" });
    const res = await getVersionText(row.id);
    setBusy(null);
    if (!res.success || !res.data) {
      setNotice({ tone: "bad", text: res.error ?? "Could not open that version." });
      return;
    }
    const body = res.data.body;
    setTexts((prev) => ({ ...prev, [row.id]: body }));
    setOpenId(row.id);
  };

  const toggleBlock = async (row: VersionRow) => {
    setBusy({ id: row.id, action: "block" });
    const res = await setVersionBlocked(row.id, !row.blocked);
    setBusy(null);
    setNotice(
      res.success
        ? {
            tone: "good",
            text: row.blocked
              ? `Unblocked. Members can be served this version of ${row.lessonTitle} again.`
              : `Blocked. Members who pick this version of ${row.lessonTitle} get the plain lesson instead.`,
          }
        : { tone: "bad", text: res.error ?? "Could not update that version." }
    );
    router.refresh();
  };

  const remove = async (row: VersionRow) => {
    setBusy({ id: row.id, action: "delete" });
    const res = await deleteVersion(row.id);
    setBusy(null);
    setConfirmId(null);
    if (res.success) {
      if (openId === row.id) setOpenId(null);
      setNotice({
        tone: "good",
        text: `Deleted. The next member who picks this version of ${row.lessonTitle} gets a freshly written one.`,
      });
    } else {
      setNotice({ tone: "bad", text: res.error ?? "Could not delete that version." });
    }
    router.refresh();
  };

  const page = overview?.page ?? 1;

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/learning-network"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--ff-muted)] hover:text-[#0F1E45]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden />
          Learning Network
        </Link>
        <div className="mt-3">
          <PageHeader
            title="Lesson versions"
            description="Every saved version of a lesson, newest first. Read any of them, block one so it's never served again, or delete one so the next request writes it fresh."
          />
        </div>
      </div>

      {error && <Notice>{error}</Notice>}
      {notice && <Notice tone={notice.tone}>{notice.text}</Notice>}

      {overview && (
        <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
          <Panel className="p-5">
            <p className="text-sm text-[var(--ff-subtle)]">Engine requests in the last 24 hours</p>
            <p className="mt-1 text-3xl font-bold tabular-nums">{overview.requestsToday}</p>
            <p className="mt-1 text-sm text-[var(--ff-muted)]">
              {overview.rewritesToday} written by the model, {overview.requestsToday - overview.rewritesToday} served
              from saved versions.
            </p>
          </Panel>
          <Panel className="p-5">
            <p className="text-sm text-[var(--ff-subtle)]">Most rewritten lessons in the last 7 days</p>
            {overview.topLessons.length === 0 ? (
              <p className="mt-2 text-sm text-[var(--ff-muted)]">No rewrites this week.</p>
            ) : (
              <ol className="mt-2 space-y-1.5">
                {overview.topLessons.map((l) => (
                  <li key={l.lessonId} className="flex items-baseline justify-between gap-4 text-[15px]">
                    <span className="min-w-0 truncate">{l.title}</span>
                    <span className="shrink-0 tabular-nums text-[var(--ff-muted)]">
                      {l.rewrites} {l.rewrites === 1 ? "rewrite" : "rewrites"}
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </Panel>
        </div>
      )}

      {overview && overview.versions.length === 0 ? (
        <EmptyState
          icon={FileText}
          title={page > 1 ? "No more versions" : "No versions yet"}
          body="Versions show up here as members choose how their lessons read."
        />
      ) : overview ? (
        <Panel className="overflow-x-auto">
          <table className="w-full min-w-[880px] text-left text-[15px]">
            <thead>
              <tr className="border-b border-[#D5DBEA] text-sm text-[var(--ff-subtle)]">
                <th className="px-5 py-3 font-medium">Lesson</th>
                <th className="px-4 py-3 font-medium">Style</th>
                <th className="px-4 py-3 font-medium">Lens</th>
                <th className="px-4 py-3 font-medium">Who gets it</th>
                <th className="px-4 py-3 font-medium">Written</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-5 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {overview.versions.map((row) => {
                const open = openId === row.id;
                const rowBusy = busy?.id === row.id;
                return (
                  <Fragment key={row.id}>
                    <tr className="border-b border-[#E9EDF6] last:border-0">
                      <td className="px-5 py-3.5 font-semibold">{row.lessonTitle}</td>
                      <td className="px-4 py-3.5">{row.styleLabel}</td>
                      <td className="px-4 py-3.5">{row.lensLabel}</td>
                      <td className="px-4 py-3.5">
                        {row.isPrivate ? <Pill tone="warn">Private to one member</Pill> : <Pill>Shared</Pill>}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-[var(--ff-muted)]">
                        <time dateTime={row.createdAt} suppressHydrationWarning>
                          {formatDate(row.createdAt)}
                        </time>
                        {row.source === "authored" && <span className="block text-xs">Written by staff</span>}
                      </td>
                      <td className="px-4 py-3.5">
                        {row.blocked ? <Pill tone="bad">Blocked</Pill> : <Pill tone="good">Served</Pill>}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            busy={rowBusy && busy?.action === "read"}
                            disabled={rowBusy}
                            onClick={() => read(row)}
                            aria-expanded={open}
                          >
                            {open ? "Close" : "Read"}
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            busy={rowBusy && busy?.action === "block"}
                            disabled={rowBusy}
                            onClick={() => toggleBlock(row)}
                          >
                            {row.blocked ? "Unblock" : "Block"}
                          </Button>
                          {confirmId === row.id ? (
                            <>
                              <Button
                                variant="danger"
                                size="sm"
                                busy={rowBusy && busy?.action === "delete"}
                                disabled={rowBusy}
                                onClick={() => remove(row)}
                              >
                                Delete for good
                              </Button>
                              <Button variant="ghost" size="sm" disabled={rowBusy} onClick={() => setConfirmId(null)}>
                                Keep
                              </Button>
                            </>
                          ) : (
                            <Button variant="ghost" size="sm" disabled={rowBusy} onClick={() => setConfirmId(row.id)}>
                              Delete
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                    {open && texts[row.id] !== undefined && (
                      <tr className="border-b border-[#E9EDF6] bg-[#F5F7FC] ff-light last:border-0">
                        <td colSpan={7} className="px-5 py-5">
                          <div className="mx-auto max-w-2xl">
                            <p className="mb-4 text-sm text-[var(--ff-subtle)]">
                              {row.lessonTitle}: {row.styleLabel}, through {row.lensLabel}
                            </p>
                            <Markdown text={texts[row.id]} />
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </Panel>
      ) : null}

      {overview && (page > 1 || overview.hasMore) && (
        <div className="flex items-center justify-between gap-3">
          {page > 1 ? (
            <Link href={`/learning-network/versions?page=${page - 1}`} className={linkClass}>
              Newer
            </Link>
          ) : (
            <span />
          )}
          <span className="text-sm text-[var(--ff-subtle)]">Page {page}</span>
          {overview.hasMore ? (
            <Link href={`/learning-network/versions?page=${page + 1}`} className={linkClass}>
              Older
            </Link>
          ) : (
            <span />
          )}
        </div>
      )}

      <p className="text-sm text-[var(--ff-subtle)]">
        Private versions were written for one member&apos;s own topic and are only ever shown to that member. Blocking
        a version sends members to the plain lesson for that style and lens; deleting it lets the engine write a new
        one. Editing a lesson clears the versions the engine wrote for it.
      </p>
    </div>
  );
}
