/**
 * Server-side rules for a password a person chooses for themselves.
 * Supabase stores passwords with bcrypt, which only uses the first 72 bytes.
 */
export const MIN_PASSWORD_LENGTH = 12;
export const MAX_PASSWORD_BYTES = 72;

export function passwordProblem(password: string, confirm: string, email?: string | null): string | null {
  if (password.length < MIN_PASSWORD_LENGTH) return `Use at least ${MIN_PASSWORD_LENGTH} characters.`;
  if (new TextEncoder().encode(password).length > MAX_PASSWORD_BYTES) return "That password is too long (72 bytes max).";
  if (password !== confirm) return "The two passwords do not match.";
  if (/^(.)\1*$/.test(password)) return "Choose a less predictable password.";
  if (email && password.toLowerCase().includes(email.toLowerCase().split("@")[0]) && email.split("@")[0].length >= 4) {
    return "Do not use your email address in your password.";
  }
  return null;
}
