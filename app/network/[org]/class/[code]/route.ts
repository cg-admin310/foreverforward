// A class's join link: /network/<org>/class/<code>. A signed-in member of the
// organization is put straight into the class and sent to the course. Anyone
// else has the code remembered (a cookie for this organization's pages) while
// they sign up, wait for a guardian or wait for approval, and their home page
// offers to join the class once they're in.

import { NextResponse } from "next/server";
import { getOrgAccess } from "@/lib/network/access";
import { joinClassByCode } from "@/lib/actions/network/learning";
import { orgPath } from "@/lib/network/constants";
import { CLASS_CODE_COOKIE } from "@/lib/network/class-invite";

const CODE = /^[A-Za-z0-9-]{3,20}$/;

export async function GET(req: Request, { params }: { params: Promise<{ org: string; code: string }> }) {
  const { org: slug, code: raw } = await params;
  const code = decodeURIComponent(raw).trim();
  const to = (path: string) => NextResponse.redirect(new URL(orgPath(slug, path), req.url));
  if (!CODE.test(code)) return to("join");

  const access = await getOrgAccess(slug);
  if (access.viewer && access.isActive) {
    const res = await joinClassByCode(access.org.id, code);
    if (res.success && res.data) {
      const done = to(`learn/${res.data.enrollmentId}`);
      done.cookies.delete({ name: CLASS_CODE_COOKIE, path: orgPath(slug) });
      return done;
    }
    const back = new URL(orgPath(slug, "home"), req.url);
    back.searchParams.set("class_error", res.error ?? "That class code didn't work.");
    return NextResponse.redirect(back);
  }

  // Not in yet: remember the code for this organization's pages.
  const next = to(access.viewer ? (access.status ? "waiting" : "join") : "join");
  next.cookies.set({
    name: CLASS_CODE_COOKIE,
    value: code,
    path: orgPath(slug),
    maxAge: 60 * 60 * 24 * 14,
    sameSite: "lax",
    httpOnly: false,
  });
  return next;
}
