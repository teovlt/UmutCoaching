// The comparison rows of the home "Services" cards (D42): the same list in
// every card, each offer ticks the ones it includes in /admin › Services
// (field `compare`). Labels per language in src/i18n/ui.ts (`programs.compare`).
export const compareKeys = ["bilan", "programme", "cardio", "checkin", "messages", "seance", "technique"] as const;

export type CompareKey = (typeof compareKeys)[number];
