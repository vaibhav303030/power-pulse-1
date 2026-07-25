// src/services/urlValidator.service.js
//
// Validates and normalizes a raw string into a usable URL object.
// Kept isolated from the controller so the validation rule (http/https only,
// forgiving of a missing scheme) can be unit-tested or reused independently.

/**
 * Validate that the string is a well-formed http/https URL.
 * Forgiving: if someone passes "example.com" with no scheme, assumes https.
 *
 * @param {string} input
 * @returns {URL | null} a URL object on success, or null if invalid.
 */
function parseUrl(input) {
  if (!input || typeof input !== 'string') return null;

  let candidate = input.trim();

  // Does the string already have SOME scheme (e.g. "ftp:", "javascript:")?
  const schemeMatch = candidate.match(/^([a-zA-Z][a-zA-Z0-9+.-]*):/);

  if (schemeMatch) {
    // It has a scheme — only http/https are acceptable, anything else
    // (ftp:, javascript:, mailto:, etc.) is rejected outright rather than
    // having "https://" awkwardly glued onto the front of it.
    const scheme = schemeMatch[1].toLowerCase();
    if (scheme !== 'http' && scheme !== 'https') return null;
  } else {
    // No scheme at all (e.g. "example.com") — assume https.
    candidate = 'https://' + candidate;
  }

  try {
    const url = new URL(candidate);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
    return url;
  } catch {
    return null;
  }
}

module.exports = { parseUrl };
