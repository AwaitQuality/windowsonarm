/**
 * Sign-in URL that brings the visitor back to where they were (and, with a
 * hash or query, to what they were doing) once Clerk has signed them in.
 */
export const signInHref = (returnTo?: string): string => {
  if (!returnTo) return "/auth/signin";
  return `/auth/signin?redirect_url=${encodeURIComponent(returnTo)}`;
};

/**
 * An absolute URL on this site for `signInHref`, so Clerk never has to guess
 * which origin a relative path belongs to. Falls back to the bare path during
 * SSR, where there is no window.
 */
export const absoluteUrl = (path: string): string =>
  typeof window === "undefined" ? path : new URL(path, window.location.href).href;
