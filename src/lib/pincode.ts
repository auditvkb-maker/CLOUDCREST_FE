// PIN-code -> State/District lookup for the registered-office selectors.
// Uses the free, public India Post API (api.postalpincode.in). Only the 6-digit
// PIN typed by the user is sent; no other user data leaves the app.

import { INDIAN_STATES } from "./form-options";

export interface PincodeLocation {
  /** Canonical state name (matches INDIAN_STATES), or the raw API value if unmapped. */
  state: string;
  /** Most common district for the PIN. */
  district: string;
  /** All distinct districts the PIN spans (usually one). */
  districts: string[];
  /** Post-office / locality names for the PIN, for city suggestions. */
  areas: string[];
}

// Map India Post state/UT spellings to the app's canonical INDIAN_STATES names.
const STATE_ALIASES: Record<string, string> = {
  "andaman & nicobar islands": "Andaman and Nicobar Islands",
  "andaman and nicobar islands": "Andaman and Nicobar Islands",
  "dadra and nagar haveli": "Dadra and Nagar Haveli and Daman and Diu",
  "daman and diu": "Dadra and Nagar Haveli and Daman and Diu",
  "dadra & nagar haveli": "Dadra and Nagar Haveli and Daman and Diu",
  orissa: "Odisha",
  pondicherry: "Puducherry",
  uttaranchal: "Uttarakhand",
  "jammu & kashmir": "Jammu and Kashmir",
};

/** Normalize an India Post state name to the canonical INDIAN_STATES value. */
export function normalizeState(raw: string): string {
  const trimmed = (raw || "").trim();
  if (!trimmed) return "";
  const exact = INDIAN_STATES.find((s) => s.toLowerCase() === trimmed.toLowerCase());
  if (exact) return exact;
  const alias = STATE_ALIASES[trimmed.toLowerCase()];
  return alias || trimmed;
}

/** Strip trailing state-suffixes the API sometimes adds, e.g. "Raigarh(MH)". */
function cleanDistrict(raw: string): string {
  return (raw || "").replace(/\s*\([^)]*\)\s*$/, "").trim();
}

export function isValidPincode(pin: string): boolean {
  return /^[1-9][0-9]{5}$/.test((pin || "").trim());
}

/**
 * Look up a 6-digit Indian PIN code. Returns null if the PIN is invalid,
 * not found, or the lookup fails (offline, rate-limited, etc.) so callers can
 * silently fall back to manual entry.
 */
export async function lookupPincode(
  pin: string,
  signal?: AbortSignal,
): Promise<PincodeLocation | null> {
  if (!isValidPincode(pin)) return null;
  try {
    const res = await fetch(`https://api.postalpincode.in/pincode/${pin.trim()}`, { signal });
    if (!res.ok) return null;
    const data = await res.json();
    const entry = Array.isArray(data) ? data[0] : null;
    if (!entry || entry.Status !== "Success" || !Array.isArray(entry.PostOffice) || entry.PostOffice.length === 0) {
      return null;
    }
    const offices = entry.PostOffice as Array<{ State: string; District: string; Name: string }>;

    // Most frequent district wins (ignores stray non-delivery offices in a neighbouring district).
    const counts = new Map<string, number>();
    for (const o of offices) {
      const d = cleanDistrict(o.District);
      if (d) counts.set(d, (counts.get(d) || 0) + 1);
    }
    const districts = [...counts.keys()].sort((a, b) => (counts.get(b)! - counts.get(a)!) || a.localeCompare(b));

    return {
      state: normalizeState(offices[0].State),
      district: districts[0] || "",
      districts,
      areas: [...new Set(offices.map((o) => o.Name).filter(Boolean))],
    };
  } catch {
    return null;
  }
}
