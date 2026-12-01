// The optional "Help us report who we serve" questions (net_member_demographics).
// Shared by the profile form, the server action that saves answers and the
// outcomes reports that count them. Asked only of members 18 and over, only in
// organizations that turned it on, and every question can be skipped.
// Answers are stored as these ids; labels can change, ids never do.

export interface DemoOption {
  id: string;
  label: string;
}

export const PREFER_NOT = "prefer_not";
const preferNot: DemoOption = { id: PREFER_NOT, label: "Prefer not to say" };

export const GENDER_OPTIONS: DemoOption[] = [
  { id: "woman", label: "Woman" },
  { id: "man", label: "Man" },
  { id: "nonbinary", label: "Nonbinary" },
  { id: "another", label: "Another gender" },
  preferNot,
];

/** US federal race and ethnicity categories (OMB, 2024), plus "another". Pick any. */
export const RACE_OPTIONS: DemoOption[] = [
  { id: "american_indian_alaska_native", label: "American Indian or Alaska Native" },
  { id: "asian", label: "Asian" },
  { id: "black", label: "Black or African American" },
  { id: "hispanic_latino", label: "Hispanic or Latino" },
  { id: "middle_eastern_north_african", label: "Middle Eastern or North African" },
  { id: "native_hawaiian_pacific_islander", label: "Native Hawaiian or Pacific Islander" },
  { id: "white", label: "White" },
  { id: "another", label: "Another race or ethnicity" },
  preferNot,
];

export const VETERAN_OPTIONS: DemoOption[] = [
  { id: "yes", label: "Yes, I served in the U.S. military" },
  { id: "no", label: "No" },
  preferNot,
];

export const EMPLOYMENT_OPTIONS: DemoOption[] = [
  { id: "full_time", label: "Working full time" },
  { id: "part_time", label: "Working part time" },
  { id: "looking", label: "Not working, looking for work" },
  { id: "not_looking", label: "Not working, not looking" },
  { id: "student", label: "In school" },
  { id: "retired", label: "Retired" },
  preferNot,
];

export const EDUCATION_OPTIONS: DemoOption[] = [
  { id: "less_than_high_school", label: "Some high school or less" },
  { id: "high_school", label: "High school diploma or GED" },
  { id: "some_college", label: "Some college or a certificate" },
  { id: "associate", label: "Associate degree" },
  { id: "bachelor", label: "Bachelor's degree" },
  { id: "graduate", label: "Graduate degree" },
  preferNot,
];

/** Groups digital equity funders ask about ("covered populations"). Pick any. */
export const COVERED_OPTIONS: DemoOption[] = [
  { id: "age_60_plus", label: "Age 60 or older" },
  { id: "veteran", label: "Veteran" },
  { id: "disability", label: "Living with a disability" },
  { id: "english_learner", label: "Learning English, or reading is hard for me" },
  { id: "rural", label: "Living in a rural area" },
  { id: "low_income", label: "Low-income household" },
  { id: "formerly_incarcerated", label: "Formerly incarcerated" },
  { id: "none", label: "None of these" },
  preferNot,
];

/** Report sections, in order, with the options that label their answers. */
export const DEMOGRAPHIC_QUESTIONS: { key: string; label: string; options: DemoOption[] }[] = [
  { key: "gender", label: "Gender", options: GENDER_OPTIONS },
  { key: "race", label: "Race and ethnicity", options: RACE_OPTIONS },
  { key: "veteran", label: "Veteran", options: VETERAN_OPTIONS },
  { key: "employment", label: "Work", options: EMPLOYMENT_OPTIONS },
  { key: "education", label: "Highest education", options: EDUCATION_OPTIONS },
  { key: "covered", label: "Covered populations", options: COVERED_OPTIONS },
  { key: "zip", label: "Zip code", options: [] },
];

export function demoLabel(options: DemoOption[], id: string): string {
  if (id === "other") return "Other zip codes";
  return options.find((o) => o.id === id)?.label ?? id;
}

export interface DemographicAnswers {
  zip: string;
  gender: string;
  race_ethnicity: string[];
  veteran: string;
  employment_status: string;
  education_level: string;
  covered_populations: string[];
}

export const EMPTY_ANSWERS: DemographicAnswers = {
  zip: "",
  gender: "",
  race_ethnicity: [],
  veteran: "",
  employment_status: "",
  education_level: "",
  covered_populations: [],
};
