// src/controllers/audit.controller.js
//
// Owns the request/response lifecycle for the audit endpoint. It doesn't
// know how fetching or HTML-parsing work internally — it just calls the
// service/model layers and translates their outcomes into HTTP responses.

const { parseUrl } = require('../services/urlValidator.service');
const { fetchWithTimeout, readBodyCapped } = require('../services/pageFetcher.service');
const AuditReport = require('../models/AuditReport');

/**
 * POST /api/audit
 * Body: { url: string }
 */
async function auditUrl(req, res) {
  const { url: rawUrl } = req.body || {};

  const parsedUrl = parseUrl(rawUrl);
  if (!parsedUrl) {
    return res.status(400).json({
      error: 'INVALID_URL',
      message: 'Please provide a valid http:// or https:// URL.',
    });
  }

  let fetchResult;
  try {
    fetchResult = await fetchWithTimeout(parsedUrl);
  } catch (err) {
    const status = err.code === 'TIMEOUT' ? 504 : 502;
    return res.status(status).json({
      error: err.code || 'FETCH_FAILED',
      message: err.message,
      responseTimeMs: err.elapsedMs ?? null,
    });
  }

  const { response, elapsedMs } = fetchResult;

  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('text/html')) {
    return res.status(415).json({
      error: 'NON_HTML_RESPONSE',
      message: `Expected an HTML page but got content-type "${contentType || 'unknown'}".`,
      httpStatus: response.status,
      responseTimeMs: elapsedMs,
    });
  }

  if (!response.ok) {
    // Still try to report on error pages (4xx/5xx) since they're often
    // real HTML pages worth auditing — but flag the status clearly.
    let html = '';
    try {
      html = await readBodyCapped(response);
    } catch {
      // fall through with empty html
    }
    const report = AuditReport.fromHtml(html, {
      finalUrl: response.url || parsedUrl.toString(),
      status: response.status,
      elapsedMs,
      warning: 'Page responded with a non-2xx HTTP status.',
    });
    return res.status(200).json(report);
  }

  let html;
  try {
    html = await readBodyCapped(response);
  } catch (err) {
    return res.status(413).json({
      error: err.code || 'READ_FAILED',
      message: err.message,
      httpStatus: response.status,
      responseTimeMs: elapsedMs,
    });
  }

  try {
    const report = AuditReport.fromHtml(html, {
      finalUrl: response.url || parsedUrl.toString(),
      status: response.status,
      elapsedMs,
    });
    return res.status(200).json(report);
  } catch (err) {
    // Parsing shouldn't realistically throw with cheerio, but guard anyway
    // so a malformed page can never crash the server.
    return res.status(500).json({
      error: 'PARSE_FAILED',
      message: `Failed to parse page content: ${err.message}`,
      httpStatus: response.status,
      responseTimeMs: elapsedMs,
    });
  }
}

/**
 * GET /api/health
 */
function healthCheck(_req, res) {
  res.json({ ok: true });
}

module.exports = { auditUrl, healthCheck };
