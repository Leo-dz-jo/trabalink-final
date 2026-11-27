/** Shared password rules for sign-up, reset, and in-app password changes. */

const COMMON = new Set([
  "password", "password1", "password12", "password123", "passw0rd123", "12345678", "123456789",
  "1234567890", "qwertyuiop", "qwerty123", "iloveyou12", "welcome123", "admin12345", "letmein123",
  "trabalink", "trabalink123", "philippines1", "abc1234567", "11111111aa", "pass1234567",
]);

export const PASSWORD_MIN = 10;
export const PASSWORD_MAX = 128;

export function passwordProblem(value: string): string | null {
  if (!value) return "Enter your password.";
  if (value.length < PASSWORD_MIN) return `Use at least ${PASSWORD_MIN} characters.`;
  if (value.length > PASSWORD_MAX) return `Use at most ${PASSWORD_MAX} characters.`;
  if (!/[a-zA-Z]/.test(value) || !/[0-9]/.test(value)) {
    return "Include at least one letter and one number.";
  }
  if (/^(.)\1+$/.test(value)) return "Choose a password that is not one repeated character.";
  if (COMMON.has(value.toLowerCase())) return "That password is too common. Pick something less guessable.";
  return null;
}
