"use client";

/**
 * Enroll — two doors, kept apart the way the site is:
 * - Programs: the in-person side (Stories from My Future, Future Tech, Career
 *   Forward workshops). Sign up for the next one.
 * - Courses: Learning Network courses are taught as classes. Join an open class
 *   (at Forever Forward or a partner organization), or get on the list for the
 *   next one.
 * Three steps (choose, your details, all set) feed createEnrollmentRequest.
 *
 * - `initialProgram` (from `?program=<slug>`) preselects a program and starts on
 *   the details step; `umbrella` (from `?program=<umbrella>`) filters the cards.
 * - Drop-ins (Future Tech Sessions) get a short form; cohort
 *   programs get the full one; youth programs are filled in by a parent or
 *   guardian.
 * - Errors are inline (aria-invalid + aria-describedby), focus moves to the
 *   first invalid field on submit, and to the new step's heading on each step.
 */

import { useRef, useState } from "react";
import { OpenClassesList } from "@/components/network/open-classes-list";
import type { OpenClass } from "@/lib/network/open-classes";
import { flushSync } from "react-dom";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight, ArrowLeft, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/shared/badge";
import { FFIcon, isFFIconName, type FFIconName } from "@/components/shared/ff-icons";
import {
  ErrorSummary,
  FieldError,
  SelectField,
  TextAreaField,
  TextField,
} from "@/components/forms/fields";
import { createEnrollmentRequest } from "@/lib/actions/program-access";
import { cn } from "@/lib/utils";
import {
  enrollablePrograms,
  getEnrollableProgram,
  type EnrollableProgram,
  type EnrollUmbrellaFilter,
} from "./enrollable-programs";

const EASE = [0.16, 1, 0.3, 1] as const;

function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <div className="inline-flex items-center gap-2 text-[11px] sm:text-xs font-semibold tracking-[0.28em] uppercase text-[var(--ff-accent)]">
      <span className="inline-block h-px w-8 bg-current opacity-60" />
      {children}
    </div>
  );
}

type FormStep = "program" | "details" | "confirmation";

interface FormData {
  program: string;
  // Participant (for youth programs: the young person)
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  // Contact (for youth programs: the parent or guardian's email and phone)
  email: string;
  phone: string;
  // Address
  address: string;
  city: string;
  state: string;
  zip: string;
  // Adult cohort programs
  employmentStatus: string;
  itExperience: string;
  // Youth programs
  parentGuardianName: string;
  schoolName: string;
  gradeLevel: string;
  // General
  howDidYouHear: string;
  goals: string;
  barriers: string;
  notes: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  // Optional: an agency or case manager who referred them
  referralAgency: string;
  referralName: string;
  referralEmail: string;
}

type FieldKey = Exclude<keyof FormData, "program">;

const initialFormData: FormData = {
  program: "",
  firstName: "",
  lastName: "",
  dateOfBirth: "",
  email: "",
  phone: "",
  address: "",
  city: "",
  state: "CA",
  zip: "",
  employmentStatus: "",
  itExperience: "",
  parentGuardianName: "",
  schoolName: "",
  gradeLevel: "",
  howDidYouHear: "",
  goals: "",
  barriers: "",
  notes: "",
  emergencyContactName: "",
  emergencyContactPhone: "",
  referralAgency: "",
  referralName: "",
  referralEmail: "",
};

const STEPS: { key: FormStep; label: string }[] = [
  { key: "program", label: "Choose a program" },
  { key: "details", label: "Your details" },
  { key: "confirmation", label: "All set" },
];

const NEXT_STEPS: { icon: FFIconName; title: string; text: string }[] = [
  {
    icon: "route",
    title: "You apply",
    text: "A few minutes, no essays, no fees. Done from your phone.",
  },
  {
    icon: "crew",
    title: "We call",
    text: "A real team member reads every word and reaches out within a week.",
  },
  {
    icon: "rocket",
    title: "You start",
    text: "We handle the details together. You show up ready to build.",
  },
];

// ---------------------------------------------------------------------------
// Field definitions
// ---------------------------------------------------------------------------

type Option = [value: string, label: string];

const EMPLOYMENT_OPTIONS: Option[] = [
  ["employed-full", "Employed full-time"],
  ["employed-part", "Employed part-time"],
  ["unemployed-looking", "Not working, looking for work"],
  ["unemployed-not", "Not working, not looking right now"],
  ["self-employed", "Self-employed"],
  ["student", "Student"],
];

const IT_OPTIONS: Option[] = [
  ["none", "No IT experience"],
  ["basic", "Basic (can use computers)"],
  ["intermediate", "Intermediate (some tech skills)"],
  ["advanced", "Advanced (worked in tech)"],
];

const HEAR_OPTIONS: Option[] = [
  ["social-media", "Social media"],
  ["friend-family", "Friend or family"],
  ["community-event", "Community event"],
  ["school", "School"],
  ["church", "Church"],
  ["partner-org", "Partner organization"],
  ["google", "Google search"],
  ["other", "Other"],
];

function ordinal(n: number): string {
  const suffix = n === 1 ? "st" : n === 2 ? "nd" : n === 3 ? "rd" : "th";
  return `${n}${suffix}`;
}

const GRADE_OPTIONS: Option[] = [
  ["K", "Kindergarten"],
  ...Array.from({ length: 12 }, (_, i): Option => [String(i + 1), `${ordinal(i + 1)} grade`]),
  ["not-in-school", "Not in school right now"],
];

type Check = "email" | "phone" | "zip" | "pastDate";

type FieldSpec = {
  label: string;
  required: boolean;
  /** Error when a required field is empty. */
  missing?: string;
  check?: Check;
  hint?: string;
  type?: "text" | "email" | "tel" | "date";
  autoComplete?: string;
  inputMode?: "numeric" | "tel" | "email";
  options?: Option[];
  rows?: number;
};

type SectionDef = {
  title: string;
  icon: FFIconName;
  intro?: string;
  /** Each inner array is one row; two keys render side by side on wider screens. */
  rows: FieldKey[][];
};

type FormLayout = {
  sections: SectionDef[];
  fields: Partial<Record<FieldKey, FieldSpec>>;
};

/** The optional referral group every form ends with. */
const REFERRAL_SECTION: SectionDef = {
  title: "Referred by an agency or case manager?",
  icon: "network",
  intro: "Optional. If an agency or a case manager sent you our way, tell us who.",
  rows: [["referralAgency"], ["referralName", "referralEmail"]],
};

const REFERRAL_FIELDS: Partial<Record<FieldKey, FieldSpec>> = {
  referralAgency: { label: "Agency", required: false, autoComplete: "off" },
  referralName: { label: "Their name", required: false, autoComplete: "off" },
  referralEmail: { label: "Their email", required: false, check: "email", type: "email", autoComplete: "off" },
};

function getFormLayout(program: EnrollableProgram): FormLayout {
  if (program.formKind === "short") {
    return {
      sections: [
        {
          title: "About you",
          icon: "compass",
          rows: [["firstName", "lastName"], ["email", "phone"], ["zip"], ["notes"]],
        },
        REFERRAL_SECTION,
      ],
      fields: {
        firstName: { label: "First name", required: true, missing: "Enter your first name", autoComplete: "given-name" },
        lastName: { label: "Last name", required: true, missing: "Enter your last name", autoComplete: "family-name" },
        email: { label: "Email", required: true, missing: "Enter your email address", check: "email", type: "email", autoComplete: "email" },
        phone: program.classInterest
          ? {
              label: "Phone",
              required: true,
              missing: "Enter your phone number",
              check: "phone",
              type: "tel",
              autoComplete: "tel",
              hint: "We'll call you with the next class dates and place.",
            }
          : { label: "Phone", required: false, check: "phone", type: "tel", autoComplete: "tel", hint: "For a text reminder before it starts." },
        zip: { label: "ZIP code", required: true, missing: "Enter your ZIP code", check: "zip", autoComplete: "postal-code", inputMode: "numeric" },
        notes: {
          label: "Anything we should know?",
          required: false,
          hint: "Questions, access needs, or who's coming with you.",
          rows: 3,
        },
        ...REFERRAL_FIELDS,
      },
    };
  }

  const isYouth = program.formKind === "youth";
  const noun = program.participantNoun ?? "child";

  const addressFields: Partial<Record<FieldKey, FieldSpec>> = {
    address: { label: "Street address", required: true, missing: "Enter your street address", autoComplete: "street-address" },
    city: { label: "City", required: true, missing: "Enter your city", autoComplete: "address-level2" },
    state: { label: "State", required: true, missing: "Enter your state", autoComplete: "address-level1" },
    zip: { label: "ZIP code", required: true, missing: "Enter your ZIP code", check: "zip", autoComplete: "postal-code", inputMode: "numeric" },
  };

  const goalFields: Partial<Record<FieldKey, FieldSpec>> = {
    howDidYouHear: { label: "How did you hear about us?", required: true, missing: "Choose how you heard about us", options: HEAR_OPTIONS },
    goals: {
      label: isYouth
        ? `What does your ${noun} hope to get out of it?`
        : "What do you hope to achieve through this program?",
      required: true,
      missing: isYouth
        ? `Tell us what your ${noun} hopes to get out of it`
        : "Tell us what you hope to achieve",
      hint: "A sentence or two is plenty. No wrong answers here.",
      rows: 3,
    },
    barriers: {
      label: "Anything that could get in the way?",
      required: false,
      hint: "Transportation, childcare, work schedule: tell us and our team will help you plan around it.",
      rows: 2,
    },
    emergencyContactName: {
      label: "Emergency contact name",
      required: true,
      missing: "Enter an emergency contact's name",
    },
    emergencyContactPhone: {
      label: "Emergency contact phone",
      required: true,
      missing: "Enter an emergency contact's phone number",
      check: "phone",
      type: "tel",
    },
  };

  const closingSections: SectionDef[] = [
    {
      title: "Goals",
      icon: "route",
      rows: [["howDidYouHear"], ["goals"], ["barriers"]],
    },
    {
      title: "Emergency contact",
      icon: "spark",
      intro: isYouth
        ? "Someone besides you we can call if we can't reach you."
        : "Someone we can call if we can't reach you.",
      rows: [["emergencyContactName", "emergencyContactPhone"]],
    },
    REFERRAL_SECTION,
  ];

  if (isYouth) {
    return {
      sections: [
        {
          title: "You (parent or guardian)",
          icon: "crew",
          intro: "We'll contact you, not your " + noun + ".",
          rows: [["parentGuardianName"], ["email", "phone"]],
        },
        {
          title: `Your ${noun}`,
          icon: "compass",
          rows: [["firstName", "lastName"], ["dateOfBirth"], ["schoolName", "gradeLevel"]],
        },
        {
          title: "Home address",
          icon: "network",
          rows: [["address"], ["city"], ["state", "zip"]],
        },
        ...closingSections,
      ],
      fields: {
        parentGuardianName: { label: "Your full name", required: true, missing: "Enter your full name", autoComplete: "name" },
        email: { label: "Your email", required: true, missing: "Enter your email address", check: "email", type: "email", autoComplete: "email" },
        phone: { label: "Your phone", required: true, missing: "Enter your phone number", check: "phone", type: "tel", autoComplete: "tel" },
        firstName: { label: `Your ${noun}'s first name`, required: true, missing: `Enter your ${noun}'s first name`, autoComplete: "off" },
        lastName: { label: `Your ${noun}'s last name`, required: true, missing: `Enter your ${noun}'s last name`, autoComplete: "off" },
        dateOfBirth: {
          label: `Your ${noun}'s date of birth`,
          required: true,
          missing: `Enter your ${noun}'s date of birth`,
          check: "pastDate",
          type: "date",
          autoComplete: "off",
        },
        schoolName: { label: "School", required: false, autoComplete: "off" },
        gradeLevel: { label: "Grade", required: false, options: GRADE_OPTIONS },
        ...addressFields,
        ...goalFields,
        ...REFERRAL_FIELDS,
      },
    };
  }

  // Adult cohort programs: the full form.
  return {
    sections: [
      {
        title: "About you",
        icon: "compass",
        rows: [["firstName", "lastName"], ["email", "phone"], ["dateOfBirth"]],
      },
      {
        title: "Address",
        icon: "network",
        rows: [["address"], ["city"], ["state", "zip"]],
      },
      {
        title: "Work and tech background",
        icon: "briefcase",
        intro: "This helps us meet you where you are. No experience is required.",
        rows: [["employmentStatus"], ["itExperience"]],
      },
      ...closingSections,
    ],
    fields: {
      firstName: { label: "First name", required: true, missing: "Enter your first name", autoComplete: "given-name" },
      lastName: { label: "Last name", required: true, missing: "Enter your last name", autoComplete: "family-name" },
      email: { label: "Email", required: true, missing: "Enter your email address", check: "email", type: "email", autoComplete: "email" },
      phone: { label: "Phone", required: true, missing: "Enter your phone number", check: "phone", type: "tel", autoComplete: "tel" },
      dateOfBirth: {
        label: "Date of birth",
        required: true,
        missing: "Enter your date of birth",
        check: "pastDate",
        type: "date",
        autoComplete: "bday",
      },
      ...addressFields,
      employmentStatus: {
        label: "Current employment status",
        required: true,
        missing: "Choose your employment status",
        options: EMPLOYMENT_OPTIONS,
      },
      itExperience: {
        label: "IT and tech experience",
        required: true,
        missing: "Choose your tech experience level",
        options: IT_OPTIONS,
      },
      ...goalFields,
      ...REFERRAL_FIELDS,
    },
  };
}

/** Field keys in the order they appear on the page. */
function fieldOrder(layout: FormLayout): FieldKey[] {
  return layout.sections.flatMap((s) => s.rows.flat());
}

const fieldId = (key: FieldKey) => `enroll-${key}`;

type FieldErrors = Partial<Record<FieldKey, string>>;

function validate(data: FormData, layout: FormLayout): FieldErrors {
  const errors: FieldErrors = {};
  for (const key of fieldOrder(layout)) {
    const spec = layout.fields[key];
    if (!spec) continue;
    const value = data[key].trim();
    if (!value) {
      if (spec.required) errors[key] = spec.missing ?? `Enter ${spec.label.toLowerCase()}`;
      continue;
    }
    switch (spec.check) {
      case "email":
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
          errors[key] = "Enter a full email address, including the @ and the part after it";
        }
        break;
      case "phone": {
        const digits = value.replace(/\D/g, "");
        if (!(digits.length === 10 || (digits.length === 11 && digits.startsWith("1")))) {
          errors[key] = "Enter a 10-digit phone number, including the area code";
        }
        break;
      }
      case "zip":
        if (!/^\d{5}(-\d{4})?$/.test(value)) errors[key] = "Enter a 5-digit ZIP code";
        break;
      case "pastDate": {
        const date = new Date(`${value}T00:00:00`);
        const time = date.getTime();
        if (Number.isNaN(time) || time > Date.now() || date.getFullYear() < 1900) {
          errors[key] = "Enter a real date of birth, in the past";
        }
        break;
      }
    }
  }
  return errors;
}

/** Section card wrapper for the details form. */
function FormSection({
  icon,
  title,
  intro,
  children,
}: {
  icon: FFIconName;
  title: string;
  intro?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="bg-white ff-light rounded-2xl p-6 sm:p-7 border border-[#CBD2E3]">
      <h3 className="flex items-center gap-3 text-lg font-semibold text-[#0F1E45]">
        <span
          className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#F2A93B]/10 border border-[#F2A93B]/30 text-[var(--ff-accent)]"
          aria-hidden
        >
          <FFIcon name={icon} className="h-5 w-5" />
        </span>
        {title}
      </h3>
      {intro && <p className="mt-2 text-sm text-[var(--ff-muted)]">{intro}</p>}
      <div className="mt-6 space-y-4">{children}</div>
    </div>
  );
}

export type EnrollTrack = "program" | "course";

export function EnrollContent({
  initialProgram,
  umbrella,
  initialTrack,
  openClasses = [],
}: {
  initialProgram?: string;
  umbrella?: EnrollUmbrellaFilter;
  initialTrack?: EnrollTrack;
  openClasses?: OpenClass[];
}) {
  const preselected = initialProgram ? getEnrollableProgram(initialProgram) : undefined;
  const [track, setTrack] = useState<EnrollTrack>(preselected?.track ?? initialTrack ?? "program");

  const [step, setStep] = useState<FormStep>(preselected ? "details" : "program");
  const [formData, setFormData] = useState<FormData>({
    ...initialFormData,
    program: preselected?.slug ?? "",
  });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [programError, setProgramError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [emailSent, setEmailSent] = useState(false);
  const [showAllPrograms, setShowAllPrograms] = useState(false);

  // Set when the step changes from a user action, so the new step's heading
  // (matched by its data-step) takes focus once it mounts, after the old step's
  // exit animation. Not set on first load, so landing on the page doesn't move
  // focus.
  const focusStepHeading = useRef<FormStep | null>(null);
  const stepHeadingRef = (el: HTMLHeadingElement | null) => {
    if (el && focusStepHeading.current && el.dataset.step === focusStepHeading.current) {
      focusStepHeading.current = null;
      el.focus();
    }
  };

  const goToStep = (next: FormStep) => {
    focusStepHeading.current = next;
    setStep(next);
  };

  const selectedProgram = getEnrollableProgram(formData.program);
  const layout = selectedProgram ? getFormLayout(selectedProgram) : null;

  const offered = enrollablePrograms.filter((p) => !p.hidden && p.track === track);
  const umbrellaPicks = umbrella && !showAllPrograms ? offered.filter((p) => umbrella.slugs.includes(p.slug)) : [];
  const visiblePrograms = umbrellaPicks.length ? umbrellaPicks : offered;

  const chooseTrack = (next: EnrollTrack) => {
    setTrack(next);
    setFormData((prev) => ({ ...prev, program: "" }));
    setProgramError(null);
  };

  const updateField = (field: FieldKey, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const chooseProgram = (slug: string) => {
    setFormData((prev) => ({ ...prev, program: slug }));
    setProgramError(null);
    setErrors({});
  };

  const handleContinue = () => {
    if (!selectedProgram) {
      flushSync(() => setProgramError("Choose a program to continue."));
      const first = visiblePrograms[0];
      if (first) document.getElementById(`program-${first.slug}`)?.focus();
      return;
    }
    setProgramError(null);
    goToStep("details");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (!selectedProgram || !layout) {
      setProgramError("Choose a program to continue.");
      goToStep("program");
      return;
    }

    const found = validate(formData, layout);
    const firstInvalid = fieldOrder(layout).find((key) => found[key]);
    if (firstInvalid) {
      // Render aria-invalid and the error text before focus lands on the field.
      flushSync(() => setErrors(found));
      document.getElementById(fieldId(firstInvalid))?.focus();
      return;
    }
    setErrors({});
    setIsSubmitting(true);

    const kind = selectedProgram.formKind;
    const trimmed = Object.fromEntries(
      Object.entries(formData).map(([k, v]) => [k, v.trim()])
    ) as unknown as FormData;
    const participantName = `${trimmed.firstName} ${trimmed.lastName}`.trim();
    // Only the referral lines they filled in.
    const referral = Object.fromEntries(
      (["referralAgency", "referralName", "referralEmail"] as const)
        .filter((key) => trimmed[key])
        .map((key) => [key, trimmed[key]])
    );

    // The application lands directly in Program Requests, keyed by email, with
    // every field the applicant filled in. Approving it grants program access.
    const details: Record<string, unknown> =
      kind === "short"
        ? {
            firstName: trimmed.firstName,
            lastName: trimmed.lastName,
            email: trimmed.email,
            phone: trimmed.phone,
            zip: trimmed.zip,
            programName: selectedProgram.name,
            umbrella: selectedProgram.umbrella,
            formKind: kind,
            ...referral,
          }
        : {
            firstName: trimmed.firstName,
            lastName: trimmed.lastName,
            email: trimmed.email,
            phone: trimmed.phone,
            dateOfBirth: trimmed.dateOfBirth,
            address: trimmed.address,
            city: trimmed.city,
            state: trimmed.state,
            zip: trimmed.zip,
            programName: selectedProgram.name,
            umbrella: selectedProgram.umbrella,
            formKind: kind,
            ...(kind === "adult"
              ? {
                  employmentStatus: trimmed.employmentStatus,
                  itExperience: trimmed.itExperience,
                }
              : {
                  filledInBy: "parent or guardian",
                  parentGuardianName: trimmed.parentGuardianName,
                  parentGuardianPhone: trimmed.phone,
                  parentGuardianEmail: trimmed.email,
                  schoolName: trimmed.schoolName,
                  gradeLevel: trimmed.gradeLevel,
                }),
            goals: trimmed.goals,
            barriers: trimmed.barriers,
            emergencyContactName: trimmed.emergencyContactName,
            emergencyContactPhone: trimmed.emergencyContactPhone,
            howDidYouHear: trimmed.howDidYouHear,
            ...referral,
          };

    try {
      const result = await createEnrollmentRequest({
        email: trimmed.email,
        fullName: participantName,
        contactName: kind === "youth" ? trimmed.parentGuardianName : undefined,
        program: selectedProgram.slug,
        source: "website",
        phone: trimmed.phone || undefined,
        message: (kind === "short" ? trimmed.notes : trimmed.goals) || undefined,
        details,
      });

      if (result.success) {
        setEmailSent(Boolean(result.data?.emailSent));
        goToStep("confirmation");
      } else {
        console.error("Failed to submit application:", result.error);
        setSubmitError(
          "Something went wrong and your sign-up wasn't sent. Please try again, or call us at (323) 970-7083."
        );
      }
    } catch (error) {
      console.error("Error submitting enrollment:", error);
      setSubmitError(
        "Something went wrong and your sign-up wasn't sent. Please try again, or call us at (323) 970-7083."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const stepIndex = STEPS.findIndex((s) => s.key === step);
  const isYouth = selectedProgram?.formKind === "youth";
  const isShort = selectedProgram?.formKind === "short";
  const noun = selectedProgram?.participantNoun ?? "child";

  const errorItems = layout
    ? fieldOrder(layout)
        .filter((key) => errors[key])
        .map((key) => ({ id: fieldId(key), message: errors[key] as string }))
    : [];

  const renderField = (key: FieldKey) => {
    const spec = layout?.fields[key];
    if (!spec) return null;
    const common = {
      id: fieldId(key),
      label: spec.label,
      required: spec.required,
      hint: spec.hint,
      error: errors[key],
      name: key,
      value: formData[key],
    };
    if (spec.options) {
      return (
        <SelectField
          key={key}
          {...common}
          onChange={(e) => updateField(key, e.target.value)}
        >
          <option value="">Select one</option>
          {spec.options.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </SelectField>
      );
    }
    if (spec.rows) {
      return (
        <TextAreaField
          key={key}
          {...common}
          rows={spec.rows}
          onChange={(e) => updateField(key, e.target.value)}
        />
      );
    }
    return (
      <TextField
        key={key}
        {...common}
        type={spec.type ?? "text"}
        autoComplete={spec.autoComplete}
        inputMode={spec.inputMode}
        onChange={(e) => updateField(key, e.target.value)}
      />
    );
  };

  const isClassInterest = Boolean(selectedProgram?.classInterest);
  const confirmationItems = [
    emailSent ? "Check your inbox: a confirmation email is on its way" : null,
    "Our team reads what you sent, every word",
    isClassInterest
      ? "We call you with the next class dates and place"
      : isShort
        ? "We get in touch with the date, time, and place"
        : "We set up a quick call (more conversation than interview)",
    isClassInterest
      ? null
      : isShort
        ? "You show up and build something"
        : "You get your acceptance and next steps",
  ].filter((item): item is string => Boolean(item));

  return (
    <>
      {/* Hero — the launch pad */}
      <section className="relative pb-12 pt-28 lg:pb-14 lg:pt-32 bg-[#0A1533] ff-dark overflow-hidden">
        <div className="absolute inset-0 bg-starfield bg-starfield-twinkle" aria-hidden />
        <div className="absolute inset-0 bg-blueprint opacity-30" aria-hidden />
        <div
          className="aurora-blob absolute -top-32 -right-32 w-[28rem] h-[28rem] rounded-full bg-[#F2A93B]/12"
          aria-hidden
        />
        <div
          className="aurora-blob absolute -bottom-40 -left-24 w-[26rem] h-[26rem] rounded-full bg-[#2B4C9B]/15"
          style={{ animationDelay: "-8s" }}
          aria-hidden
        />

        <div className="relative z-10 max-w-5xl mx-auto px-5 sm:px-6 lg:px-8 text-center">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: EASE }}
          >
            <div className="flex justify-center">
              <Eyebrow>
                Get Involved · Enroll
                <span className="inline-block h-px w-8 bg-current opacity-60" />
              </Eyebrow>
            </div>
            <h1 className="mt-5 text-4xl sm:text-5xl lg:text-6xl font-bold text-white leading-[1.05] tracking-tight">
              Join a free class{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#F2A93B] via-[#FFC85C] to-[#F2A93B]">
                or program in LA.
              </span>
            </h1>
            <p className="mt-6 text-lg sm:text-xl text-white/70 max-w-2xl mx-auto leading-relaxed">
              Pick one and save your spot. Not sure which fits?{" "}
              <Link href="/get-started" className="font-semibold text-white underline decoration-[#F2A93B] decoration-2 underline-offset-4">
                Tell us about you
              </Link>{" "}
              and we&apos;ll help you choose.
            </p>
            <div className="mt-7 flex flex-wrap justify-center items-center gap-x-5 gap-y-2 text-sm text-white/70">
              {[
                "Free for the people in them",
                "Adults, youth, and families welcome",
                "A real person follows up with you",
              ].map((chip) => (
                <span key={chip} className="inline-flex items-center gap-2">
                  <span className="h-1 w-1 rounded-full bg-[#F2A93B]" aria-hidden />
                  {chip}
                </span>
              ))}
            </div>
            <div
              role="group"
              aria-label="What are you signing up for?"
              className="mx-auto mt-9 grid max-w-2xl gap-3 sm:grid-cols-2"
            >
              {([
                { id: "program", title: "A program", text: "Sign up for the next Stories from My Future or Future Tech." },
                { id: "course", title: "A course", text: "Find an open class in the Learning Network, or get on the list." },
              ] as const).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  aria-pressed={track === t.id}
                  onClick={() => {
                    chooseTrack(t.id);
                    if (step !== "program") goToStep("program");
                    document.getElementById("enroll-form")?.scrollIntoView({ behavior: "smooth", block: "start" });
                  }}
                  className={cn(
                    "rounded-2xl border-2 p-5 text-left transition-all",
                    track === t.id
                      ? "border-[#F2A93B] bg-[#F2A93B]/15"
                      : "border-white/15 bg-white/[0.04] hover:border-[#F2A93B]/50"
                  )}
                >
                  <span className="block text-lg font-semibold text-white">{t.title}</span>
                  <span className="mt-1 block text-sm leading-relaxed text-white/70">{t.text}</span>
                </button>
              ))}
            </div>
          </motion.div>
        </div>

        <div className="absolute bottom-0 left-0 right-0 h-1 bg-[#F2A93B]" aria-hidden />
      </section>

      {/* Step indicator: the current step in text, with a visual track beside it */}
      <section className="py-8 bg-white ff-light border-b border-[#CBD2E3]">
        <div className="max-w-2xl mx-auto px-5 sm:px-6 lg:px-8">
          <p className="text-center text-sm font-semibold text-[#0F1E45]">
            Step {stepIndex + 1} of {STEPS.length}: {STEPS[stepIndex]?.label}
          </p>
          <div className="mt-4 flex items-center justify-center" aria-hidden>
            {STEPS.map((s, index) => {
              const done = index < stepIndex;
              const active = index === stepIndex;
              return (
                <div
                  key={s.key}
                  className={cn("flex items-center", index < STEPS.length - 1 && "flex-1 sm:flex-initial")}
                >
                  <div className="flex items-center gap-2.5">
                    <div
                      className={cn(
                        "flex items-center justify-center w-9 h-9 rounded-full text-sm font-semibold transition-all",
                        active && "bg-[#F2A93B] text-[#0F1E45] shadow-[0_0_20px_rgba(242,169,59,0.4)]",
                        done && "bg-[#2B4C9B] text-white",
                        !active && !done && "bg-transparent border-2 border-[#CBD2E3] text-[var(--ff-subtle)]"
                      )}
                    >
                      {done ? <CheckCircle2 className="h-4 w-4" /> : index + 1}
                    </div>
                    <span
                      className={cn(
                        "text-sm hidden sm:inline whitespace-nowrap",
                        active ? "text-[#0F1E45] font-semibold" : "text-[var(--ff-subtle)]"
                      )}
                    >
                      {s.label}
                    </span>
                  </div>
                  {index < STEPS.length - 1 && (
                    <div className="relative flex-1 sm:w-14 lg:w-20 h-0.5 mx-3 sm:mx-4 bg-[#CBD2E3] overflow-hidden rounded-full">
                      <div
                        className={cn(
                          "absolute inset-y-0 left-0 bg-gradient-to-r from-[#F2A93B] to-[#FFC85C] transition-all duration-500",
                          index < stepIndex ? "w-full" : "w-0"
                        )}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Form Content */}
      <section id="enroll-form" className="scroll-mt-20 py-12 lg:py-16 bg-[#F5F7FC] ff-light">
        <div className={cn("mx-auto px-5 sm:px-6 lg:px-8", track === "course" && step === "program" ? "max-w-4xl" : "max-w-2xl")}>
          <AnimatePresence mode="wait">
            {/* Step 1: Program Selection */}
            {step === "program" && (
              <motion.div
                key="program"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
              >
                <div className="text-center">
                  <div className="flex justify-center">
                    <Eyebrow>Step one</Eyebrow>
                  </div>
                  <h2
                    ref={stepHeadingRef}
                    data-step="program"
                    tabIndex={-1}
                    className="mt-4 font-semibold text-[#0F1E45] text-3xl sm:text-4xl tracking-tight"
                  >
                    {track === "course" ? "Find your class." : "Pick your program."}
                  </h2>
                  <p className="mt-3 text-[var(--ff-muted)] max-w-xl mx-auto">
                    {track === "course"
                      ? "Learning Network courses are taught as classes. Join one that's open now, at Forever Forward or a partner organization, or tell us what you want and we'll call when a class opens near you."
                      : "Hands-on programs for kids, teens, adults and the whole family. Pick the one that fits and we'll save you a spot at the next one. You can't get this wrong."}
                  </p>
                </div>

                {track === "course" && (
                  <div className="mt-12">
                    <h3 className="text-xl font-semibold text-[#0F1E45]">Classes open to join</h3>
                    <div className="mt-4">
                      <OpenClassesList classes={openClasses} waitlistHref="#course-interest" />
                    </div>
                    <div id="course-interest" className="scroll-mt-24 mt-14 border-t border-[#CBD2E3] pt-10">
                      <h3 className="text-xl font-semibold text-[#0F1E45]">Nothing that fits? Get on the list.</h3>
                      <p className="mt-2 text-sm leading-relaxed text-[var(--ff-muted)]">
                        Pick a course, and a real person will call you when a class opens near you.
                      </p>
                    </div>
                  </div>
                )}

                <fieldset
                  className="mt-12"
                  aria-describedby={programError ? "program-error" : undefined}
                >
                  <legend className="text-sm font-semibold text-[#0F1E45]">
                    {track === "course" ? "Choose a course" : "Choose one program"}
                    <span className="ml-1.5 text-xs font-normal text-[var(--ff-muted)]">(required)</span>
                  </legend>

                  {umbrella && umbrellaPicks.length > 0 && (
                    <p className="mt-2 text-sm text-[var(--ff-muted)]">
                      {showAllPrograms ? (
                        "Showing every program."
                      ) : (
                        <>
                          Showing {umbrella.name} programs.{" "}
                          <button
                            type="button"
                            onClick={() => setShowAllPrograms(true)}
                            className="font-semibold text-[var(--ff-accent)] underline underline-offset-2"
                          >
                            Show all programs
                          </button>
                        </>
                      )}
                    </p>
                  )}

                  {programError && <FieldError id="program-error">{programError}</FieldError>}

                  <div className="mt-4 space-y-4">
                    {visiblePrograms.map((program) => {
                      const active = formData.program === program.slug;
                      const inputId = `program-${program.slug}`;
                      return (
                        <label
                          key={program.slug}
                          htmlFor={inputId}
                          className={cn(
                            "relative block w-full cursor-pointer text-left p-6 rounded-2xl border-2 transition-all",
                            "has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-[color:var(--ff-ring)]",
                            active
                              ? "border-[#F2A93B] bg-[#FEF4E2] ff-light shadow-[0_8px_30px_rgba(242,169,59,0.2)]"
                              : "border-[#CBD2E3] bg-white ff-light hover:border-[#F2A93B]/50"
                          )}
                        >
                          <input
                            type="radio"
                            id={inputId}
                            name="program"
                            value={program.slug}
                            checked={active}
                            onChange={() => chooseProgram(program.slug)}
                            aria-labelledby={`${inputId}-name`}
                            aria-describedby={programError ? `${inputId}-desc program-error` : `${inputId}-desc`}
                            className="sr-only"
                          />
                          <span className="flex items-start gap-4">
                            {isFFIconName(program.icon) && (
                              <span
                                aria-hidden
                                className={cn(
                                  "flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border transition-colors",
                                  active
                                    ? "bg-[#F2A93B] border-[#D98A1C] text-[#0F1E45]"
                                    : "bg-[#F2A93B]/10 border-[#F2A93B]/30 text-[var(--ff-accent)]"
                                )}
                              >
                                <FFIcon name={program.icon} className="h-6 w-6" />
                              </span>
                            )}
                            <span className="flex-1">
                              <span className="block text-[10px] font-semibold tracking-[0.2em] uppercase text-[var(--ff-accent)] mb-1">
                                {program.umbrella}
                              </span>
                              <span className="flex flex-wrap items-center gap-2 mb-1">
                                <span
                                  id={`${inputId}-name`}
                                  className="text-lg font-semibold text-[#0F1E45]"
                                >
                                  {program.name}
                                </span>
                                <Badge variant={program.audience} size="sm" />
                              </span>
                              <span id={`${inputId}-desc`} className="block">
                                <span className="block text-[var(--ff-muted)] text-sm mb-3 leading-relaxed">
                                  {program.blurb}
                                </span>
                                <span className="flex flex-wrap items-center gap-2">
                                  <span className="inline-flex items-center rounded-full border border-[#F2A93B]/40 bg-[#F2A93B]/10 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-[var(--ff-accent)]">
                                    {program.duration}
                                  </span>
                                  <span className="inline-flex items-center rounded-full border border-[#CBD2E3] px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-[var(--ff-subtle)]">
                                    {program.format}
                                  </span>
                                </span>
                              </span>
                            </span>
                            <span
                              aria-hidden
                              className={cn(
                                "w-6 h-6 shrink-0 rounded-full border-2 flex items-center justify-center transition-colors",
                                active ? "border-[#F2A93B] bg-[#F2A93B]" : "border-[#CBD2E3]"
                              )}
                            >
                              {active && <CheckCircle2 className="h-4 w-4 text-[#0F1E45]" />}
                            </span>
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </fieldset>

                <div className="mt-8 text-center">
                  <Button type="button" onClick={handleContinue} size="lg" className="min-w-[200px]">
                    Continue
                    <ArrowRight className="ml-2 h-4 w-4" aria-hidden />
                  </Button>
                </div>

                <p className="text-center text-sm text-[var(--ff-subtle)] mt-6">
                  Looking for Making Moments, like Crown Work or Movies on the Menu?{" "}
                  <Link
                    href="/events"
                    className="text-[var(--ff-accent)] font-semibold underline-offset-2 hover:underline"
                  >
                    See upcoming events
                  </Link>
                </p>
                <p className="text-center text-sm text-[var(--ff-subtle)] mt-2">
                  {track === "course" ? "Looking for a program instead?" : "Looking for a course instead?"}{" "}
                  <button
                    type="button"
                    onClick={() => chooseTrack(track === "course" ? "program" : "course")}
                    className="text-[var(--ff-accent)] font-semibold underline-offset-2 hover:underline"
                  >
                    {track === "course" ? "See the programs" : "Find a class in the Learning Network"}
                  </button>
                </p>
              </motion.div>
            )}

            {/* Step 2: Details Form */}
            {step === "details" && selectedProgram && layout && (
              <motion.div
                key="details"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
              >
                <h2
                  ref={stepHeadingRef}
                  data-step="details"
                  tabIndex={-1}
                  className="font-semibold text-[#0F1E45] text-3xl sm:text-4xl tracking-tight"
                >
                  {isYouth ? `Tell us about your ${noun}.` : "Tell us about you."}
                </h2>

                <div className="mt-6 p-4 rounded-2xl bg-[#FEF4E2] ff-light border border-[#F2A93B]/40">
                  <div className="flex flex-wrap items-center gap-3">
                    {isFFIconName(selectedProgram.icon) && (
                      <span
                        aria-hidden
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F2A93B] text-[#0F1E45]"
                      >
                        <FFIcon name={selectedProgram.icon} className="h-5 w-5" />
                      </span>
                    )}
                    <div>
                      <p className="text-sm text-[var(--ff-muted)]">You&apos;re signing up for</p>
                      <p className="font-semibold text-[#0F1E45]">{selectedProgram.name}</p>
                      <p className="text-sm text-[var(--ff-muted)]">
                        {selectedProgram.duration} &middot; {selectedProgram.format}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => goToStep("program")}
                      className="ml-auto text-sm text-[var(--ff-accent)] font-semibold underline underline-offset-2"
                    >
                      Change program
                    </button>
                  </div>
                </div>

                {isYouth && (
                  <div className="mt-4 rounded-2xl bg-white ff-light border border-[#CBD2E3] p-5 text-sm text-[var(--ff-muted)] space-y-2">
                    <p className="font-semibold text-[#0F1E45]">
                      A parent or guardian fills in this form.
                    </p>
                    <p>
                      Fill it in yourself, or sit down and do it together with your {noun}.
                      {selectedProgram.ages
                        ? ` This one is for ages ${selectedProgram.ages}.`
                        : ""}
                    </p>
                    <p>
                      Have a teen, 13 to 18?{" "}
                      <Link
                        href="/lula/courses/tech-ready-youth"
                        className="font-semibold text-[var(--ff-accent)] underline underline-offset-2"
                      >
                        See what they&apos;d build in Tech Ready Youth
                      </Link>
                      .
                    </p>
                  </div>
                )}

                <p className="mt-6 text-sm text-[var(--ff-muted)]">
                  {isShort ? "This is a short sign-up. " : ""}
                  All fields are required unless marked optional.
                </p>

                <ErrorSummary errors={errorItems} className="mt-6" />

                <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-8">
                  {layout.sections.map((section) => (
                    <FormSection
                      key={section.title}
                      icon={section.icon}
                      title={section.title}
                      intro={section.intro}
                    >
                      {section.rows.map((row) =>
                        row.length > 1 ? (
                          <div key={row.join("-")} className="grid sm:grid-cols-2 gap-4">
                            {row.map((key) => renderField(key))}
                          </div>
                        ) : (
                          renderField(row[0])
                        )
                      )}
                    </FormSection>
                  ))}

                  {submitError && (
                    <div
                      role="alert"
                      className="rounded-2xl border-2 border-destructive bg-white ff-light p-4 text-sm font-medium text-destructive"
                    >
                      {submitError}
                    </div>
                  )}

                  {/* Submit Buttons */}
                  <div className="flex flex-wrap items-center justify-between gap-4 pt-4">
                    <Button type="button" variant="outline" onClick={() => goToStep("program")}>
                      <ArrowLeft className="mr-2 h-4 w-4" aria-hidden />
                      Back
                    </Button>
                    <Button type="submit" size="lg" disabled={isSubmitting}>
                      {isSubmitting ? "Sending..." : isShort ? "Save my spot" : "Submit application"}
                    </Button>
                  </div>
                </form>
              </motion.div>
            )}

            {/* Step 3: Confirmation */}
            {step === "confirmation" && (
              <motion.div
                key="confirmation"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="text-center"
              >
                <div className="relative w-24 h-24 mx-auto mb-8" aria-hidden>
                  <div className="absolute inset-0 rounded-full bg-[#F2A93B]/15 animate-pulse-glow-subtle" />
                  <div className="relative w-24 h-24 rounded-full bg-gradient-to-br from-[#F2A93B] to-[#D98A1C] flex items-center justify-center text-[#0F1E45] shadow-[0_0_40px_rgba(242,169,59,0.4)]">
                    <FFIcon name="rocket" className="h-11 w-11" />
                  </div>
                </div>

                <div className="flex justify-center">
                  <Eyebrow>Sign-up received</Eyebrow>
                </div>

                <h2
                  ref={stepHeadingRef}
                  data-step="confirmation"
                  tabIndex={-1}
                  className="mt-4 text-3xl sm:text-4xl font-bold text-[#0F1E45] tracking-tight"
                >
                  That was the hard part.
                </h2>

                <p className="mt-4 text-[var(--ff-muted)] text-lg max-w-lg mx-auto">
                  You&apos;re on the list for {selectedProgram?.name ?? "your program"}. A
                  real person from Forever Forward will reach out within a week.
                </p>
                {emailSent && (
                  <p className="mt-2 text-[var(--ff-muted)] max-w-lg mx-auto">
                    We sent an email to {formData.email.trim()}. Open it for your next step.
                  </p>
                )}
                <p className="mt-3 text-sm text-[var(--ff-subtle)] max-w-lg mx-auto">
                  While you wait, see{" "}
                  <Link
                    href="/events"
                    className="text-[var(--ff-accent)] font-semibold underline-offset-2 hover:underline"
                  >
                    what&apos;s coming up
                  </Link>{" "}
                  or {selectedProgram?.formKind === "youth" ? "play on" : "browse the"}{" "}
                  <Link
                    href={selectedProgram?.formKind === "youth" ? "/lula" : "/network#upcoming"}
                    className="text-[var(--ff-accent)] font-semibold underline-offset-2 hover:underline"
                  >
                    {selectedProgram?.formKind === "youth" ? "LULA, our free learning site for kids and teens" : "classes in the Learning Network"}
                  </Link>
                  .
                  {selectedProgram?.formKind === "youth" && " Signing up another child? Fill in the form again with the same email. We keep them together."}
                </p>

                <div className="mt-8 bg-white ff-light rounded-2xl p-6 sm:p-7 border border-[#CBD2E3] text-left max-w-md mx-auto">
                  <h3 className="font-semibold text-[#0F1E45] mb-4">What happens next</h3>
                  <ol className="space-y-3">
                    {confirmationItems.map((item, index) => (
                      <li key={item} className="flex items-start gap-3 text-sm text-[var(--ff-muted)]">
                        <span
                          aria-hidden
                          className="flex items-center justify-center w-5 h-5 rounded-full bg-[#F2A93B] text-[#0F1E45] text-xs font-bold shrink-0"
                        >
                          {index + 1}
                        </span>
                        {item}
                      </li>
                    ))}
                  </ol>
                </div>

                <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
                  <Button asChild>
                    <Link href="/">Return Home</Link>
                  </Button>
                  <Button asChild variant="outline">
                    <Link href="/programs">Explore Other Programs</Link>
                  </Button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </section>

      {/* What happens next — the flight plan */}
      {step !== "confirmation" && (
        <section className="relative bg-[#0A1533] ff-dark py-20 lg:py-24 overflow-hidden">
          <div className="absolute inset-0 bg-starfield opacity-60" aria-hidden />
          <div
            className="aurora-blob absolute -top-32 right-1/4 w-[26rem] h-[26rem] rounded-full bg-[#F2A93B]/10"
            aria-hidden
          />
          <div className="relative max-w-6xl mx-auto px-5 sm:px-6 lg:px-8">
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-10%" }}
              transition={{ duration: 0.8, ease: EASE }}
              className="text-center"
            >
              <div className="flex justify-center">
                <Eyebrow>What happens next</Eyebrow>
              </div>
              <h2 className="mt-5 font-semibold text-white text-3xl sm:text-4xl tracking-tight">
                Three steps. That&apos;s the whole thing.
              </h2>
            </motion.div>

            <div className="mt-12 grid sm:grid-cols-3 gap-6">
              {NEXT_STEPS.map((item, i) => (
                <motion.div
                  key={item.title}
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-10%" }}
                  transition={{ duration: 0.7, delay: i * 0.1, ease: EASE }}
                  className="relative rounded-2xl border border-white/10 bg-white/[0.04] backdrop-blur p-7"
                >
                  <span className="absolute top-5 right-6 text-outline-gold font-bold text-4xl leading-none select-none" aria-hidden>
                    0{i + 1}
                  </span>
                  <span
                    aria-hidden
                    className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#F2A93B]/15 border border-[#F2A93B]/30 text-[#FFC85C]"
                  >
                    <FFIcon name={item.icon} className="h-6 w-6" />
                  </span>
                  <h3 className="mt-5 text-lg font-semibold text-white">{item.title}</h3>
                  <p className="mt-2 text-white/70 text-sm leading-relaxed">{item.text}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Help Section */}
      {step !== "confirmation" && (
        <section className="py-12 bg-[#FEF4E2] ff-light">
          <div className="max-w-3xl mx-auto px-5 sm:px-6 lg:px-8 text-center">
            <p className="text-[var(--ff-muted)]">
              Stuck on a question? Happens to everybody.{" "}
              <Link
                href="/contact"
                className="text-[var(--ff-accent)] font-semibold underline-offset-2 hover:underline"
              >
                Contact us
              </Link>{" "}
              or call{" "}
              <a
                href="tel:+13239707083"
                className="text-[var(--ff-accent)] font-semibold underline-offset-2 hover:underline"
              >
                (323) 970-7083
              </a>
            </p>
          </div>
        </section>
      )}
    </>
  );
}
