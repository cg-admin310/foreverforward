// Remembers which school a visitor picked, on their own device, and sends them there.

import { NextResponse, type NextRequest } from "next/server";
import { asSchool, SCHOOL_COOKIE } from "@/lib/lula/school";

const TO = ["courses", "tutors"];

export async function GET(req: NextRequest, { params }: { params: Promise<{ school: string }> }) {
  const school = asSchool((await params).school);
  const to = req.nextUrl.searchParams.get("to") ?? "";
  const path = TO.includes(to) ? `/lula/${to}` : school === "elementary" ? "/lula/little" : "/lula/outpost";
  const res = NextResponse.redirect(new URL(school ? path : "/lula", req.url));
  if (school) res.cookies.set(SCHOOL_COOKIE, school, { maxAge: 180 * 86_400, sameSite: "lax", path: "/lula" });
  return res;
}
