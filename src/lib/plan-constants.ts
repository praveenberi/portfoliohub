/** Metered feature keys enforced by the app. CUSTOM = display-only bullet. */
export const METERED_KEYS = ["RESUME", "COVER_LETTER", "MOCK_EXAM"] as const;
export type MeteredKey = (typeof METERED_KEYS)[number];
export const FEATURE_KEYS = [...METERED_KEYS, "CUSTOM"] as const;

export const FEATURE_META: Record<string, { label: string; unit: string }> = {
  RESUME: { label: "Resume downloads", unit: "resume" },
  COVER_LETTER: { label: "Cover letters", unit: "cover letter" },
  MOCK_EXAM: { label: "Mock exams", unit: "exam" },
  CUSTOM: { label: "Custom feature", unit: "" },
};


