export type SignupPending = {
  email: string;
  accountType: "personal" | "business";
  username?: string | null;
  fullName?: string;
};

const KEY = "upio_signup_pending";

export function saveSignupPending(data: SignupPending) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    /* ignore */
  }
}

export function loadSignupPending(): SignupPending | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return null;
    return JSON.parse(raw) as SignupPending;
  } catch {
    return null;
  }
}

export function clearSignupPending() {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}
