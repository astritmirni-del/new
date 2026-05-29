/**
 * User information masking utilities for review privacy
 * - Admin sees full names and details
 * - Business sees masked information (y*****@*****.com)
 * - Customers see first name and initial
 */

export type UserInfo = {
  id: string;
  full_name?: string | null;
  email?: string | null;
};

export type MaskingContext = "admin" | "business" | "public";

/**
 * Mask email for business/public viewers
 * Example: john.doe@example.com → j*****@*****.com
 */
export function maskEmail(email: string | null | undefined): string {
  if (!email) return "Anonymous";
  
  const [local, domain] = email.split("@");
  if (!local || !domain) return email;
  
  const maskedLocal = local.charAt(0) + "*".repeat(Math.max(3, local.length - 1));
  const maskedDomain = "*".repeat(Math.max(3, domain.length - 2));
  
  return `${maskedLocal}@${maskedDomain}.${domain.split(".").pop()}`;
}

/**
 * Mask name for business/public viewers
 * Example: John Doe → J**** D****
 */
export function maskFullName(fullName: string | null | undefined): string {
  if (!fullName) return "Anonymous";
  
  const parts = fullName.trim().split(/\s+/);
  if (parts.length === 0) return "Anonymous";
  
  // Show first letter of each part + asterisks
  return parts
    .map((part) => {
      if (part.length <= 1) return part;
      return part.charAt(0) + "*".repeat(Math.max(2, part.length - 1));
    })
    .join(" ");
}

/**
 * Get display name for review author based on context
 * @param context - Who is viewing: admin, business, or public
 * @param userInfo - User information from database
 * @returns Display name appropriate for context
 */
export function getReviewAuthorDisplay(
  context: MaskingContext,
  userInfo: UserInfo | null | undefined
): string {
  if (!userInfo) return "Anonymous";
  
  switch (context) {
    case "admin":
      // Admin sees full name with email as fallback
      return userInfo.full_name || maskEmail(userInfo.email);
    
    case "business":
      // Business sees masked email first, then masked name
      if (userInfo.email) {
        return maskEmail(userInfo.email);
      }
      return maskFullName(userInfo.full_name);
    
    case "public":
      // Public sees masked name
      return maskFullName(userInfo.full_name);
    
    default:
      return "Anonymous";
  }
}

/**
 * Get subtitle/hint for review author display
 * Explains to business what they're seeing
 */
export function getReviewAuthorHint(context: MaskingContext): string | null {
  switch (context) {
    case "business":
      return "Email khartuar (privatësia e klientit)";
    default:
      return null;
  }
}

/**
 * Should we show the user's ID in admin context?
 * Useful for database lookups
 */
export function shouldShowUserId(context: MaskingContext): boolean {
  return context === "admin";
}
