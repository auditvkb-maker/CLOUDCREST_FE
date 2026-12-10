// Shared registered-office address helpers: a District dropdown populated from
// the selected State, and a PIN-code auto-fill hook that sets State + District
// from the India Post API. Styling matches the inline inputs used in the wizards.

import { useEffect, useMemo, useRef } from "react";
import { districtsForState } from "@/lib/india-geo";
import { isValidPincode, lookupPincode, type PincodeLocation } from "@/lib/pincode";

const fieldCls = (error?: boolean) =>
  "w-full bg-input border rounded-lg px-3 py-2.5 text-sm ring-focus transition-shadow " +
  (error ? "border-destructive focus:ring-destructive/25" : "border-border");

export function DistrictSelect({
  state,
  value,
  onChange,
  error,
  placeholder = "Select district…",
}: {
  state: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  placeholder?: string;
}) {
  const options = useMemo(() => {
    const base = districtsForState(state);
    // Always include the current value (e.g. one auto-filled from a PIN code that
    // isn't in the bundled list) so it displays even when the dataset is stale.
    return value && !base.includes(value) ? [value, ...base] : base;
  }, [state, value]);

  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={fieldCls(!!error)}
    >
      <option value="">{placeholder}</option>
      {options.map((d) => (
        <option key={d} value={d}>
          {d}
        </option>
      ))}
    </select>
  );
}

/**
 * Watches a PIN-code value; once it's a valid 6-digit PIN, debounces and looks it
 * up, then calls onResolved with the state/district/areas. Silently does nothing
 * on failure so manual entry still works. Re-runs only when the PIN changes.
 */
export function usePincodeAutofill(
  pincode: string,
  onResolved: (loc: PincodeLocation) => void,
  enabled = true,
) {
  const cbRef = useRef(onResolved);
  cbRef.current = onResolved;
  const lastRef = useRef("");

  useEffect(() => {
    const pin = (pincode || "").trim();
    if (!enabled || !isValidPincode(pin) || pin === lastRef.current) return;
    const ctl = new AbortController();
    const t = setTimeout(async () => {
      const loc = await lookupPincode(pin, ctl.signal);
      if (loc) {
        lastRef.current = pin;
        cbRef.current(loc);
      }
    }, 450);
    return () => {
      clearTimeout(t);
      ctl.abort();
    };
  }, [pincode, enabled]);
}
