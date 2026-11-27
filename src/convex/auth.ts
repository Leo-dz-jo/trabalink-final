import { convexAuth } from "@convex-dev/auth/server";
import { Password } from "@convex-dev/auth/providers/Password";
import { passwordProblem } from "../lib/password";
import { emailOtp } from "./auth/emailOtp";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * Password is the only way into an account; there is no anonymous or
 * guest sign-in.
 *
 * The email code provider is wired into Password as both `verify` and
 * `reset`, so it is only used to:
 *   1. confirm a new email address after password sign-up, and
 *   2. confirm ownership before a password reset or password change.
 */
const password = Password({
  profile: (params) => {
    const email =
      typeof params.email === "string" ? params.email.trim().toLowerCase() : "";
    if (!email || email.length > 254 || !EMAIL_PATTERN.test(email)) {
      throw new Error("A valid email address is required.");
    }
    return { email };
  },
  validatePasswordRequirements: (value) => {
    const problem = passwordProblem(typeof value === "string" ? value : "");
    if (problem) throw new Error(problem);
  },
  verify: emailOtp,
  reset: emailOtp,
});

export const { auth, signIn, signOut, store, isAuthenticated } = convexAuth({
  providers: [password],
});
