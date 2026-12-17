function flagEnabled(envVar: string, defaultValue: boolean) {
  const raw = process.env[envVar];
  if (raw === undefined) return defaultValue;
  return raw !== "false" && raw !== "0";
}

export const flags = {
  stripePayments: flagEnabled("FEATURE_STRIPE_PAYMENTS", true),
  aiFeatures: flagEnabled("FEATURE_AI", true),
  eSignature: flagEnabled("FEATURE_ESIGNATURE", true),
  // Testimonials, portfolio projects and blog posts from the database on the
  // public site. Off by default: the demo seed fills those tables with
  // fictional entries. Turn on once they hold only real, approved content.
  publicCmsContent: flagEnabled("FEATURE_PUBLIC_CMS_CONTENT", false),
  // "Continue with Google" on the staff sign-in page. Off until the Google
  // OAuth client is set up in Google Cloud and Supabase (a later release).
  // Email + password sign-in does not depend on it.
  googleSignIn: flagEnabled("FEATURE_GOOGLE_SIGNIN", false),
};
