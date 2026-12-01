// What a network looks like inside each kind of business. The path from the
// internet to the desks never changes; the rooms and devices do, so a store
// sponsor gets registers and a stockroom and a restaurant gets a kitchen.

import type { BusinessType } from "@/lib/network/types";

export type DeviceIcon =
  | "desk"
  | "register"
  | "printer"
  | "camera"
  | "display"
  | "scanner"
  | "phone"
  | "tablet"
  | "laptop"
  | "tv"
  | "console"
  | "speaker"
  | "terminal";

export interface DeviceSpec {
  label: string;
  icon: DeviceIcon;
  /** What stops working for the people here when this device goes offline. */
  impact: string;
}

export interface BusinessTemplate {
  /** e.g. "{name} Store" */
  place: (name: string) => string;
  zoneA: { name: string; devices: DeviceSpec[] };
  zoneB: { name: string; devices: DeviceSpec[] };
  wireless: DeviceSpec[];
}

/** "{name} {word}", unless the name already ends with that word ("Harborview Clinic", not "Harborview Clinic Clinic"). */
function named(name: string, word: string): string {
  return new RegExp(`\\b${word}$`, "i").test(name.trim()) ? name.trim() : `${name.trim()} ${word}`;
}

export const BUSINESS_TEMPLATES: Record<BusinessType, BusinessTemplate> = {
  store: {
    place: (n) => named(n, "Store"),
    zoneA: {
      name: "Sales floor",
      devices: [
        { label: "Register 1", icon: "register", impact: "can't take card payments" },
        { label: "Register 2", icon: "register", impact: "can't take card payments" },
        { label: "Self-checkout", icon: "terminal", impact: "goes out of service" },
        { label: "Price checker", icon: "scanner", impact: "can't look up prices" },
      ],
    },
    zoneB: {
      name: "Stockroom and office",
      devices: [
        { label: "Back office PC", icon: "desk", impact: "can't place orders" },
        { label: "Label printer", icon: "printer", impact: "can't print shelf labels" },
        { label: "Camera recorder", icon: "camera", impact: "stops saving video" },
      ],
    },
    wireless: [
      { label: "Staff handheld", icon: "phone", impact: "can't check stock" },
      { label: "Manager tablet", icon: "tablet", impact: "loses the schedule" },
      { label: "Guest Wi-Fi phone", icon: "phone", impact: "loses guest Wi-Fi" },
    ],
  },
  restaurant: {
    place: (n) => n,
    zoneA: {
      name: "Front of house",
      devices: [
        { label: "Host stand", icon: "terminal", impact: "can't see open tables" },
        { label: "POS terminal 1", icon: "register", impact: "can't ring up orders" },
        { label: "POS terminal 2", icon: "register", impact: "can't ring up orders" },
        { label: "Card reader", icon: "scanner", impact: "can't take cards" },
      ],
    },
    zoneB: {
      name: "Kitchen and office",
      devices: [
        { label: "Kitchen display", icon: "display", impact: "stops showing new orders to the cooks" },
        { label: "Ticket printer", icon: "printer", impact: "stops printing tickets" },
        { label: "Office PC", icon: "desk", impact: "can't run payroll" },
      ],
    },
    wireless: [
      { label: "Server tablet", icon: "tablet", impact: "can't send orders from the table" },
      { label: "Delivery tablet", icon: "tablet", impact: "misses delivery orders" },
      { label: "Guest Wi-Fi phone", icon: "phone", impact: "loses guest Wi-Fi" },
    ],
  },
  office: {
    place: (n) => named(n, "Center"),
    zoneA: {
      name: "Workspace",
      devices: [
        { label: "Desk 1", icon: "desk", impact: "can't reach email or files" },
        { label: "Desk 2", icon: "desk", impact: "can't reach email or files" },
        { label: "Desk 3", icon: "desk", impact: "can't reach email or files" },
        { label: "Shared printer", icon: "printer", impact: "stops printing" },
      ],
    },
    zoneB: {
      name: "Front desk and classroom",
      devices: [
        { label: "Front desk", icon: "desk", impact: "can't check people in" },
        { label: "Classroom screen", icon: "display", impact: "can't show the lesson" },
        { label: "Door camera", icon: "camera", impact: "stops recording" },
      ],
    },
    wireless: [
      { label: "Student laptop", icon: "laptop", impact: "drops off Wi-Fi" },
      { label: "Staff phone", icon: "phone", impact: "drops off Wi-Fi" },
      { label: "Visitor phone", icon: "phone", impact: "loses guest Wi-Fi" },
    ],
  },
  clinic: {
    place: (n) => named(n, "Clinic"),
    zoneA: {
      name: "Exam rooms",
      devices: [
        { label: "Exam room 1", icon: "desk", impact: "can't open patient charts" },
        { label: "Exam room 2", icon: "desk", impact: "can't open patient charts" },
        { label: "Nurse station", icon: "desk", impact: "can't see the schedule" },
        { label: "Lab printer", icon: "printer", impact: "can't print lab labels" },
      ],
    },
    zoneB: {
      name: "Front office",
      devices: [
        { label: "Check-in desk", icon: "terminal", impact: "can't check patients in" },
        { label: "Billing PC", icon: "desk", impact: "can't submit claims" },
        { label: "Lobby camera", icon: "camera", impact: "stops recording" },
      ],
    },
    wireless: [
      { label: "Provider tablet", icon: "tablet", impact: "loses chart access" },
      { label: "Staff phone", icon: "phone", impact: "drops off Wi-Fi" },
      { label: "Patient Wi-Fi phone", icon: "phone", impact: "loses guest Wi-Fi" },
    ],
  },
  warehouse: {
    place: (n) => named(n, "Warehouse"),
    zoneA: {
      name: "Warehouse floor",
      devices: [
        { label: "Packing station", icon: "terminal", impact: "can't pack orders" },
        { label: "Label printer", icon: "printer", impact: "can't print shipping labels" },
        { label: "Dock scanner", icon: "scanner", impact: "can't check in trucks" },
        { label: "Dock screen", icon: "display", impact: "goes blank" },
      ],
    },
    zoneB: {
      name: "Shipping office",
      devices: [
        { label: "Shipping PC", icon: "desk", impact: "can't book pickups" },
        { label: "Office printer", icon: "printer", impact: "stops printing" },
        { label: "Yard camera", icon: "camera", impact: "stops recording" },
      ],
    },
    wireless: [
      { label: "Handheld scanner", icon: "scanner", impact: "can't scan packages" },
      { label: "Driver tablet", icon: "tablet", impact: "loses the route" },
      { label: "Supervisor phone", icon: "phone", impact: "drops off Wi-Fi" },
    ],
  },
  school: {
    place: (n) => named(n, "Campus"),
    zoneA: {
      name: "Classrooms",
      devices: [
        { label: "Classroom 1 screen", icon: "display", impact: "can't show the lesson" },
        { label: "Classroom 2 screen", icon: "display", impact: "can't show the lesson" },
        { label: "Teacher PC", icon: "desk", impact: "can't take attendance" },
        { label: "Copier", icon: "printer", impact: "stops printing" },
      ],
    },
    zoneB: {
      name: "Front office and library",
      devices: [
        { label: "Front office", icon: "desk", impact: "can't sign visitors in" },
        { label: "Library PC", icon: "desk", impact: "can't check out books" },
        { label: "Hallway camera", icon: "camera", impact: "stops recording" },
      ],
    },
    wireless: [
      { label: "Student laptop", icon: "laptop", impact: "drops off Wi-Fi" },
      { label: "Teacher tablet", icon: "tablet", impact: "drops off Wi-Fi" },
      { label: "Guest Wi-Fi phone", icon: "phone", impact: "loses guest Wi-Fi" },
    ],
  },
};

/** The home layout: one box does every job a business splits up. */
export const HOME_DEVICES = {
  wired: [
    { label: "TV", icon: "tv", impact: "stops streaming" },
    { label: "Game console", icon: "console", impact: "drops out of the match" },
    { label: "Work laptop", icon: "laptop", impact: "drops the video call" },
  ] as DeviceSpec[],
  wireless: [
    { label: "Phone", icon: "phone", impact: "falls back to cell data" },
    { label: "Tablet", icon: "tablet", impact: "can't load homework" },
    { label: "Smart speaker", icon: "speaker", impact: "stops playing music" },
  ] as DeviceSpec[],
};
