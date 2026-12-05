import { parsePaymentProofPath } from "./media";
import { parseText } from "./validation";

export const AGE_GROUPS = [["under12", "Under 12"], ["all", "All Ages"]] as const;
export const HEAR_FROM = ["Instagram", "WhatsApp group", "Friend", "At an event", "Other"] as const;

export type AgeGroup = (typeof AGE_GROUPS)[number][0];

export type Registration = {
  fullName: string;
  bladerName: string;
  whatsapp: string;
  address: string;
  ageGroup: AgeGroup;
  guardianName: string | null;
  guardianWhatsapp: string | null;
  hearFrom: string | null;
  acceptedPayment: boolean;
  photoConsent: boolean;
  paymentProofPath: string;
};

/**
 * Normalises to E.164. A number written with + keeps its country code; anything else is Indonesian
 * (08xx / 62xx / 8xx become +62xx).
 */
export function normalizeWhatsapp(raw: unknown): string {
  const digits = typeof raw === "string" ? raw.replace(/[\s\-().]/g, "") : "";
  const foreign = digits.startsWith("+") && !digits.startsWith("+62");
  const number = foreign ? digits : `+62${digits.replace(/^\+?62/, "").replace(/^0/, "")}`;
  const valid = foreign ? /^\+[1-9][0-9]{7,14}$/ : /^\+62[0-9]{8,13}$/;
  if (!valid.test(number)) throw new Error("Invalid WhatsApp number");
  return number;
}

export const checked = (v: unknown) => v === "on" || v === "true";

export function oneOf<T extends string>(raw: unknown, allowed: readonly T[], label: string): T {
  if (typeof raw !== "string" || !(allowed as readonly string[]).includes(raw)) throw new Error(`${label} is required`);
  return raw as T;
}

export function parseAddress(raw: unknown): string {
  const v = parseText(raw, "Address", 300).replace(/\s+/g, " ");
  if (v.length < 5) throw new Error("Address must be at least 5 characters");
  return v;
}

export function parseRegistration(get: (key: string) => unknown): Registration {
  const fullName = parseText(get("full_name"), "Full name", 60).replace(/\s+/g, " ");
  if (fullName.length < 2) throw new Error("Full name must be at least 2 characters");
  const bladerName = parseText(get("blader_name"), "Blader name", 40).replace(/\s+/g, " ");
  if (bladerName.length < 2) throw new Error("Blader name must be at least 2 characters");

  const ageGroup = oneOf(get("age_group"), AGE_GROUPS.map(([v]) => v), "Age group");
  const minor = ageGroup === "under12";
  const guardianName = minor ? parseText(get("guardian_name"), "Guardian name", 60) : null;
  const guardianWhatsapp = minor ? normalizeWhatsapp(get("guardian_whatsapp")) : null;

  if (!checked(get("accepted_payment"))) throw new Error("Accept the payment statement to continue");

  return {
    fullName,
    bladerName,
    whatsapp: normalizeWhatsapp(get("whatsapp")),
    address: parseAddress(get("address")),
    ageGroup,
    guardianName,
    guardianWhatsapp,
    hearFrom: parseText(get("hear_from"), "Sumber", 40, "") || null,
    acceptedPayment: true,
    photoConsent: checked(get("photo_consent")),
    paymentProofPath: parsePaymentProofPath(get("payment_proof")),
  };
}

/** Honeypot: the hidden "website" field is only ever filled in by bots. */
export const isBot = (get: (key: string) => unknown) => typeof get("website") === "string" && get("website") !== "";
