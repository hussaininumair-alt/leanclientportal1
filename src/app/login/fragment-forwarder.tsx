"use client";

import { useEffect } from "react";

/**
 * If Supabase sends an invitation or recovery link back to the sign-in page
 * (its fallback when the redirect URL isn't on the allow list), forward the
 * session fragment to the set-password page.
 */
export function FragmentForwarder() {
  useEffect(() => {
    const hash = window.location.hash;
    if (hash.includes("access_token=") || hash.includes("error_code=")) {
      const error = hash.includes("error_code=") ? "?error=expired" : "";
      window.location.replace(`/auth/set-password${error}${error ? "" : hash}`);
    }
  }, []);
  return null;
}
