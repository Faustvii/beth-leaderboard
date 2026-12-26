/**
 * Checks the browser-supplied origin headers for a state-changing request. A missing Origin can be
 * validated with Referer, but requests with neither header are rejected because a cross-site
 * navigation can omit both.
 *
 * @param headers - Request headers supplied by the browser.
 * @param hostUrl - The application's canonical URL.
 * @returns Whether every supplied origin matches the application origin.
 */
export function isSameOriginRequest(
  headers: Record<string, string | null | undefined>,
  hostUrl: string,
): boolean {
  const originHeaders = [headers.origin, headers.referer].filter(
    (value): value is string => Boolean(value),
  );

  if (originHeaders.length === 0) return false;

  try {
    const expectedOrigin = new URL(hostUrl).origin;

    return originHeaders.every((value) => {
      try {
        return new URL(value).origin === expectedOrigin;
      } catch {
        return false;
      }
    });
  } catch {
    return false;
  }
}
