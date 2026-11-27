import type { AuthConfig } from "convex/server";

// The deployment issues its own JWTs (iss = CONVEX_SITE_URL, no `kid` header),
// validated through OIDC discovery at `${domain}/.well-known/openid-configuration`
// and served by auth.addHttpRoutes() in http.ts. Keep this as a standard
// provider entry: a `customJwt` provider rejects tokens without a `kid`,
// which would leave sign-in unconfirmed.
export default {
  providers: [
    {
      domain: process.env.CONVEX_SITE_URL!,
      applicationID: "convex",
    },
  ],
} satisfies AuthConfig;
