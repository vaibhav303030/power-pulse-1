// src/services/pageFetcher.service.js
//
// Handles the actual network fetch of a target page: enforces a timeout so
// a slow/hanging site can't hang the request forever, and caps the response
// body size so a huge page can't exhaust memory. All failure modes are
// surfaced as typed Errors (with a `.code`) so the controller can translate
// them into the right HTTP status.

const FETCH_TIMEOUT_MS = 8000;
const MAX_BYTES = 5 * 1024 * 1024; // 5MB

/**
 * Fetch a URL with a timeout, following redirects.
 *
 * @param {URL} url
 * @returns {Promise<{ response: Response, elapsedMs: number }>}
 */
async function fetchWithTimeout(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  const start = Date.now();

  try {
    const response = await fetch(url.toString(), {
      signal: controller.signal,
      redirect: 'follow',
      headers: {
        // Some sites block requests with no UA at all.
        'User-Agent': 'PagePulse-Auditor/1.0 (+https://digitalheroesco.com)',
      },
    });
    const elapsedMs = Date.now() - start;
    return { response, elapsedMs };
  } catch (err) {
    const elapsedMs = Date.now() - start;
    if (err.name === 'AbortError') {
      const timeoutErr = new Error(`Request timed out after ${FETCH_TIMEOUT_MS}ms`);
      timeoutErr.code = 'TIMEOUT';
      timeoutErr.elapsedMs = elapsedMs;
      throw timeoutErr;
    }
    const netErr = new Error(`Network error while fetching URL: ${err.message}`);
    netErr.code = 'NETWORK_ERROR';
    netErr.elapsedMs = elapsedMs;
    throw netErr;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Read a fetch Response body as text, aborting if it exceeds MAX_BYTES.
 *
 * @param {Response} response
 * @returns {Promise<string>}
 */
async function readBodyCapped(response) {
  const reader = response.body?.getReader?.();
  if (!reader) {
    // Environments without a streaming body — fall back to text().
    return response.text();
  }

  const decoder = new TextDecoder();
  let received = 0;
  let text = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    received += value.length;
    if (received > MAX_BYTES) {
      const err = new Error('Response body exceeded size limit (5MB)');
      err.code = 'TOO_LARGE';
      throw err;
    }
    text += decoder.decode(value, { stream: true });
  }
  text += decoder.decode();
  return text;
}

module.exports = { fetchWithTimeout, readBodyCapped, FETCH_TIMEOUT_MS, MAX_BYTES };
