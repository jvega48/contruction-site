function flagEnabled(envVar: string, defaultValue: boolean) {
  const raw = process.env[envVar];
  if (raw === undefined) return defaultValue;
  return raw !== "false" && raw !== "0";
}

export const flags = {
  stripePayments: flagEnabled("FEATURE_STRIPE_PAYMENTS", true),
  aiFeatures: flagEnabled("FEATURE_AI", true),
  eSignature: flagEnabled("FEATURE_ESIGNATURE", true),
};
