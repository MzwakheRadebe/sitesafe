/** SA-specific input validators. Frontend pre-flight; backend revalidates. */

export function validateSaId(v: string): string | null {
  const trimmed = v.trim();
  if (!trimmed) return null; // optional
  if (!/^\d{13}$/.test(trimmed)) return "SA ID must be exactly 13 digits — no letters or spaces.";
  return null;
}

export function validatePassport(v: string): string | null {
  const trimmed = v.trim();
  if (!trimmed) return null;
  if (!/^[A-Z0-9]{6,12}$/i.test(trimmed)) return "Passport must be 6–12 letters or digits.";
  return null;
}

export function validateMobile(v: string): string | null {
  const cleaned = v.replace(/[\s-]/g, "");
  if (!cleaned) return null;
  if (!/^(\+27|0)\d{9}$/.test(cleaned))
    return "Use SA format: 082 123 4567 or +27 82 123 4567.";
  return null;
}

/** Strip everything except digits and a leading +. Useful before save. */
export function normalizeMobile(v: string): string {
  return v.replace(/[\s-]/g, "");
}

/**
 * Format an SA mobile as the user types.
 *   "0821234567"    → "082 123 4567"
 *   "+27821234567"  → "+27 82 123 4567"
 * Anything else: group every 3 digits from the left.
 */
export function formatMobile(input: string): string {
  // Keep only digits + a single leading "+"
  let v = input.replace(/[^\d+]/g, "");
  v = v.startsWith("+") ? "+" + v.slice(1).replace(/\+/g, "") : v.replace(/\+/g, "");

  if (v.startsWith("+27")) {
    const rest = v.slice(3, 12); // up to 9 digits after +27
    const a = rest.slice(0, 2);
    const b = rest.slice(2, 5);
    const c = rest.slice(5, 9);
    return ["+27", a, b, c].filter(Boolean).join(" ");
  }
  if (v.startsWith("0")) {
    const local = v.slice(0, 10);
    const a = local.slice(0, 3);
    const b = local.slice(3, 6);
    const c = local.slice(6, 10);
    return [a, b, c].filter(Boolean).join(" ");
  }
  // Fallback: group every 3 from the left
  return v.match(/.{1,3}/g)?.join(" ") ?? v;
}

/** Mask SA ID for display: keep last 4 digits visible. */
export function maskSaId(v: string): string {
  if (!v) return "";
  return "X".repeat(Math.max(0, v.length - 4)) + v.slice(-4);
}
