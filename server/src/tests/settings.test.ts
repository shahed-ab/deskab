import { z } from "zod";

console.log("Running Phase 8 Settings & User Management Tests...");

// 1. Profile schema tests
const profileSchema = z.object({
  name: z.string().min(1, "Name is required").trim().optional(),
  jobTitle: z.string().trim().optional(),
  department: z.string().trim().optional(),
  timezone: z.string().trim().optional(),
});

const validProfile = profileSchema.safeParse({
  name: "Alex Morgan",
  jobTitle: "Senior CX Lead",
  department: "Support Engineering",
  timezone: "America/New_York",
});
if (!validProfile.success) {
  throw new Error(`Profile validation failed unexpectedly: ${JSON.stringify(validProfile.error)}`);
}

const emptyNameProfile = profileSchema.safeParse({
  name: "",
});
if (emptyNameProfile.success) {
  throw new Error("Empty name should fail validation");
}
console.log("✓ Profile validation rules passed");

// 2. Password change schema tests
const passwordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .regex(/^(?=.*[A-Za-z])(?=.*\d)/, "Password must contain at least one letter and one number"),
});

const validPassword = passwordSchema.safeParse({
  currentPassword: "OldPassword123",
  newPassword: "NewSecurePassword456",
});
if (!validPassword.success) {
  throw new Error("Valid password rejected");
}

const shortPassword = passwordSchema.safeParse({
  currentPassword: "OldPassword123",
  newPassword: "short1",
});
if (shortPassword.success) {
  throw new Error("Short password (<8 chars) should fail");
}

const noNumberPassword = passwordSchema.safeParse({
  currentPassword: "OldPassword123",
  newPassword: "onlylettershere",
});
if (noNumberPassword.success) {
  throw new Error("Password without number should fail");
}
console.log("✓ Password security validation passed");

// 3. Preferences schema tests
const preferencesSchema = z.object({
  showCitations: z.boolean().optional(),
  answerLength: z.enum(["short", "balanced", "detailed"]).optional(),
  saveHistory: z.boolean().optional(),
});

const validPrefs = preferencesSchema.safeParse({
  showCitations: true,
  answerLength: "detailed",
  saveHistory: false,
});
if (!validPrefs.success) {
  throw new Error("Valid preferences rejected");
}

const invalidAnswerLength = preferencesSchema.safeParse({
  answerLength: "ultra-long" as any,
});
if (invalidAnswerLength.success) {
  throw new Error("Invalid answer length enum value should fail");
}
console.log("✓ Preferences schema and enum validation passed");

// 4. Account deletion email matching logic
const verifyDeleteConfirmation = (accountEmail: string, inputEmail: string) => {
  return accountEmail.toLowerCase().trim() === inputEmail.toLowerCase().trim();
};

if (!verifyDeleteConfirmation("alex.morgan@deskab.com", "Alex.Morgan@deskab.com ")) {
  throw new Error("Email confirmation should match case-insensitively with trimming");
}
if (verifyDeleteConfirmation("alex.morgan@deskab.com", "other@deskab.com")) {
  throw new Error("Mismatched email confirmation should fail");
}
console.log("✓ Danger zone email confirmation matching passed");

console.log("\nAll Phase 8 Settings & User Management tests passed successfully! 🎉\n");
