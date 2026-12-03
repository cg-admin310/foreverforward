"use client";

import { ArrowRight, ExternalLink } from "lucide-react";
import { normalizeHex, readableOn } from "@/lib/network/constants";
import type { SponsorView } from "@/lib/network/types";
import { SPONSOR_FONTS } from "@/components/network/scenes/theme";
import { SponsorVideo } from "@/components/network/sponsor-video";

/**
 * A sponsor's page inside a course: their name, logo, colors, message and,
 * when they have one, a short video that only plays when pressed.
 * Restrained on purpose, so a sponsored course never reads like an ad.
 */
export function SponsorPage({
  sponsor,
  tone,
  chapterTitle,
  onContinue,
}: {
  sponsor: SponsorView;
  tone: "light" | "dark";
  chapterTitle?: string | null;
  onContinue: () => void;
}) {
  const primary = normalizeHex(sponsor.primary_color, "#0F1E45");
  const accent = normalizeHex(sponsor.accent_color, "#F2A93B");
  const font = (SPONSOR_FONTS[sponsor.font] ?? SPONSOR_FONTS.sans).css;
  const logo = tone === "dark" ? sponsor.logo_on_dark_url || sponsor.logo_url : sponsor.logo_url || sponsor.logo_on_dark_url;
  const dark = tone === "dark";

  return (
    <article className="mx-auto max-w-3xl">
      <div
        className="overflow-hidden rounded-2xl border"
        style={{
          borderColor: dark ? "var(--stage-line)" : "#D5DBEA",
          background: dark ? "var(--stage-panel)" : "#FFFFFF",
        }}
      >
        <div className="h-2" style={{ background: `linear-gradient(90deg, ${primary}, ${accent})` }} aria-hidden />
        <div className="px-6 py-10 sm:px-12 sm:py-14">
          <p className="text-[15px]" style={{ color: dark ? "var(--stage-muted)" : "#4A5677" }}>
            {chapterTitle ? `${chapterTitle} is presented by` : "This part of the course is presented by"}
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-5">
            {logo && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={logo} alt="" className="h-16 w-auto max-w-[200px] object-contain" />
            )}
            <h2
              className="text-4xl font-extrabold leading-none tracking-tight sm:text-5xl"
              style={{ fontFamily: font, color: dark ? "var(--stage-text)" : primary }}
            >
              {sponsor.name}
            </h2>
          </div>
          {sponsor.message && (
            <p className="mt-6 max-w-xl text-lg leading-relaxed" style={{ color: dark ? "var(--stage-text)" : "#1B2D5C" }}>
              {sponsor.message}
            </p>
          )}
          <SponsorVideo name={sponsor.name} url={sponsor.video_url} className="mt-8 max-w-xl" />
          <div className="mt-8 flex flex-wrap items-center gap-3">
            {sponsor.link_url && (
              <a
                href={sponsor.link_url}
                target="_blank"
                rel="noopener noreferrer sponsored"
                className="inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold"
                style={{ background: accent, color: readableOn(accent) }}
              >
                Visit {sponsor.name}
                <ExternalLink className="h-4 w-4" aria-hidden />
              </a>
            )}
            {sponsor.is_sample && (
              <span
                className="rounded-full px-3 py-1 text-xs font-medium"
                style={{ background: dark ? "var(--stage-raised)" : "#EBEFF8", color: dark ? "var(--stage-muted)" : "#4A5677" }}
              >
                Sample sponsor for review
              </span>
            )}
          </div>
        </div>
      </div>
      <div className="mt-8 flex justify-end">
        <button
          type="button"
          onClick={onContinue}
          className="inline-flex items-center gap-2 rounded-lg px-5 py-3 font-semibold"
          style={
            dark
              ? { background: "var(--stage-signal)", color: "var(--stage-bg)" }
              : { background: "var(--org-accent, #F2A93B)", color: "var(--org-on-accent, #0F1E45)" }
          }
        >
          Continue
          <ArrowRight className="h-4 w-4" aria-hidden />
        </button>
      </div>
    </article>
  );
}
