import type { AuthError } from "@supabase/supabase-js"

/** Turn Supabase Auth errors into plain language for the UI. */
export function authErrorMessage(error: AuthError | Error): string {
  const code = "code" in error ? error.code : undefined
  switch (code) {
    case "invalid_credentials":
      return "Wrong email or password."
    case "user_already_exists":
    case "email_exists":
      return "That email is already registered. Try signing in instead."
    case "weak_password":
      return "Use a password with at least 8 characters."
    case "email_not_confirmed":
      return "Please confirm your email first. Check your inbox."
    case "over_request_rate_limit":
    case "over_email_send_rate_limit":
      return "Too many attempts. Wait a minute and try again."
    case "email_address_invalid":
    case "validation_failed":
      return "That email address doesn't look right."
    case "signup_disabled":
      return "Sign-ups are closed right now."
  }
  if (/fetch|network|timed out|abort/i.test(`${error.name} ${error.message}`)) {
    return "Can't reach Craft Trail. Check your connection and try again."
  }
  return "Something went wrong. Please try again."
}
