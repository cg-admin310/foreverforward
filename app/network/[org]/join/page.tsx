import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getOrgAccess } from "@/lib/network/access";
import { orgPath } from "@/lib/network/constants";
import { AuthFrame } from "@/components/network/auth-frame";
import { AuthCard, JoinAsExisting } from "@/components/network/auth-card";
import { Notice } from "@/components/network/ui";
import { SignOutLink } from "@/components/network/sign-out-link";
import { createAdminClient } from "@/lib/supabase/admin";
import { siteUrl } from "@/lib/site";
import { SELF_SIGNUP_OPEN, SIGNUP_CLOSED_MESSAGE } from "@/lib/signup";
import Link from "next/link";

export const metadata: Metadata = { title: "Join" };

export default async function JoinPage({
  params,
  searchParams,
}: {
  params: Promise<{ org: string }>;
  searchParams: Promise<{ code?: string }>;
}) {
  const { org: slug } = await params;
  // A class join link (?code=FF-XXXX): the class route remembers the code and
  // brings people back here, or straight into the class if they're members.
  const { code } = await searchParams;
  if (code && /^[A-Za-z0-9-]{3,20}$/.test(code.trim())) redirect(orgPath(slug, `class/${encodeURIComponent(code.trim())}`));
  const access = await getOrgAccess(slug);
  const { org, viewer } = access;
  if (access.isActive) redirect(orgPath(slug, "home"));
  if (viewer && access.status) redirect(orgPath(slug, "waiting"));
  // An instructor or admin put them in a class here: that's their invitation, even while sign-up is closed.
  const invited = viewer && !SELF_SIGNUP_OPEN ? !!(await createAdminClient().from("net_enrollments").select("id").eq("org_id", org.id).eq("member_id", viewer.member.id).limit(1)).data?.length : false;

  return (
    <AuthFrame
      org={org}
      title={`Join ${org.name}`}
      lead={viewer || !SELF_SIGNUP_OPEN ? undefined : "Create your account to get your courses, the member wall, and the calendar."}
    >
      {invited && viewer && org.status === "active" ? (
        <JoinAsExisting org={{ slug: org.slug, name: org.name }} name={viewer.member.full_name || viewer.member.email} />
      ) : !SELF_SIGNUP_OPEN ? (
        <div className="space-y-3">
          {viewer ? (
            <Notice>
              You&apos;re signed in as <strong>{viewer.member.full_name || viewer.member.email}</strong>, and that account isn&apos;t part of {org.name}. Ask your instructor to add you, or get on the list for the next class.
            </Notice>
          ) : (
            <Notice>{SIGNUP_CLOSED_MESSAGE}</Notice>
          )}
          <Link
            href={orgPath(org.slug, "next-class")}
            className="flex min-h-12 w-full items-center justify-center rounded-xl bg-[var(--org-accent)] px-6 font-bold text-[var(--org-on-accent)] hover:opacity-90"
          >
            Get on the list for the next class
          </Link>
          {viewer ? (
            <p className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 pt-1 text-sm text-[var(--ff-muted)]">
              <span>Wrong place?</span>
              <a href={siteUrl("/sign-in")} className="font-semibold text-[var(--org-ink)] underline-offset-2 hover:underline">
                See all the sign-ins
              </a>
              <SignOutLink to={orgPath(org.slug, "sign-in")} />
            </p>
          ) : (
            <p className="text-center text-sm text-[var(--ff-muted)]">
              Already have an account?{" "}
              <Link href={orgPath(org.slug, "sign-in")} className="font-semibold text-[var(--org-ink)] underline-offset-2 hover:underline">
                Sign in
              </Link>
            </p>
          )}
        </div>
      ) : org.status !== "active" ? (
        <Notice tone="warn">{org.name} isn&apos;t accepting new members right now.</Notice>
      ) : viewer ? (
        <JoinAsExisting org={{ slug: org.slug, name: org.name }} name={viewer.member.full_name || viewer.member.email} />
      ) : (
        <AuthCard mode="join" org={{ slug: org.slug, name: org.name, join_mode: org.join_mode }} />
      )}
    </AuthFrame>
  );
}
