"use client";

// How much finishing a 3D scene gets, kept apart from the stage so a page can
// set it without pulling in three.js.

import { createContext } from "react";

/**
 * "high" adds ambient occlusion (objects sit on the floor instead of
 * floating); "medium" keeps glow and tone; "low" draws the scene plain.
 */
export type StageQuality = "high" | "medium" | "low";

/** Lets a preview (the staff scene gallery) pin the finishing level. */
export const StageQualityOverride = createContext<StageQuality | null>(null);
