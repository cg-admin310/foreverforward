"use client";

import { createContext, useContext } from "react";
import type { School } from "@/lib/lula/school";

/** Which school this visitor is in, or picked. The shell fills it in. */
const SchoolContext = createContext<School | null>(null);
export const SchoolProvider = SchoolContext.Provider;
export const useSchool = () => useContext(SchoolContext);
