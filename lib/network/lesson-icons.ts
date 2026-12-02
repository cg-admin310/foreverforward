// The icon names lessons may use in visual blocks ("[phone] Your phone").
// Shared by the renderer (components/network/lesson-visuals.tsx) and the
// lesson engine's prompt, so the model only picks names that draw.

export const LESSON_ICON_NAMES = [
  // devices and parts
  "phone", "laptop", "computer", "screen", "tv", "keyboard", "mouse", "camera", "speaker", "headphones", "mic",
  "printer", "battery", "power", "plug", "chip", "memory", "storage",
  // networks and the internet
  "router", "wifi", "internet", "cloud", "server", "database", "network", "signal", "satellite", "link",
  // safety
  "lock", "unlock", "key", "shield", "shield-check", "danger", "warning", "bug", "fingerprint", "eye",
  // software and files
  "app", "update", "download", "upload", "code", "terminal", "qr", "file", "folder", "image", "video", "trash", "search", "settings",
  // messages
  "email", "inbox", "send", "message", "bell",
  // people and places
  "person", "people", "home", "school", "building", "bank", "map",
  // money and time
  "money", "card", "cart", "receipt", "savings", "clock", "calendar",
  // ideas and outcomes
  "check", "x", "question", "idea", "brain", "book", "star", "heart", "sparkle", "zap", "hand", "package",
  // lens worlds
  "music", "game", "trophy", "fitness", "car", "truck", "wrench", "hammer", "medical", "ambulance", "siren",
  "fire", "kitchen", "food", "scissors",
] as const;

export type LessonIconName = (typeof LESSON_ICON_NAMES)[number];

const KNOWN = new Set<string>(LESSON_ICON_NAMES);

export function isLessonIcon(name: string): name is LessonIconName {
  return KNOWN.has(name);
}

/**
 * "[phone] Your phone" -> { icon: "phone", label: "Your phone" }. An unknown
 * name is dropped (the label still shows); anything else is just a label.
 */
export function splitIcon(text: string): { icon?: LessonIconName; label: string } {
  const m = /^\s*\[([a-z][a-z-]*)\]\s*(.*)$/.exec(text);
  if (!m) return { label: text.trim() };
  return isLessonIcon(m[1]) ? { icon: m[1], label: m[2].trim() } : { label: m[2].trim() };
}
