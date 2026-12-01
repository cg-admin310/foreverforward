// The standards registry: the outside frameworks a chapter objective can point
// at, written "<framework>:<code>" (for example "techplus:2.0").
//
// The registry itself lives in lib/network/standards.ts so the app (syllabus
// pages, certificates) can read it too. Content files import it from here.
//
// A credentialed reviewer must confirm the mapping from objectives to codes
// before it is used in a grant application. Wording rule: "aligned to", never
// "approved by" or "certified".

export {
  STANDARDS,
  FRAMEWORK_IDS,
  frameworkLabel,
  isFrameworkId,
  isKnownStandard,
  parseStandard,
  resolveStandard,
  standardLabel,
  type FrameworkId,
  type ResolvedStandard,
  type StandardCode,
  type StandardsFramework,
} from "../../lib/network/standards";
