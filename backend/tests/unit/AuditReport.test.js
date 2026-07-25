// tests/unit/AuditReport.test.js
//
// Unit tests for models/AuditReport.js — specifically AuditReport.fromHtml,
// which is the core "parsing logic" this task asks to be tested. No network
// calls involved; we feed it raw HTML strings directly.

const AuditReport = require('../../src/models/AuditReport');

const baseMeta = { finalUrl: 'https://example.com', status: 200, elapsedMs: 123 };

describe('AuditReport.fromHtml', () => {
  // --- Happy path ---------------------------------------------------------

  test('extracts title, meta description, H1 count, alt-text audit, and word count from a well-formed page', () => {
    const html = `
      <html>
        <head>
          <title>  My Page Title  </title>
          <meta name="description" content="A helpful description.">
        </head>
        <body>
          <h1>Welcome</h1>
          <img src="a.jpg" alt="A dog running">
          <img src="b.jpg">
          <img src="c.jpg" alt="">
          <p>This is some visible body text with six words.</p>
        </body>
      </html>
    `;

    const report = AuditReport.fromHtml(html, baseMeta);

    expect(report.pageTitle).toBe('My Page Title'); // trimmed
    expect(report.metaDescription).toBe('A helpful description.');
    expect(report.h1Count).toBe(1);
    expect(report.imageCount).toBe(3);
    // Only b.jpg is missing alt entirely; c.jpg has an explicit alt="" which
    // is a valid way to mark a decorative image, so it should NOT be flagged.
    expect(report.imagesMissingAlt).toBe(1);
    expect(report.approximateWordCount).toBeGreaterThan(0);
    expect(report.url).toBe(baseMeta.finalUrl);
    expect(report.httpStatus).toBe(200);
    expect(report.responseTimeMs).toBe(123);
  });

  test('falls back to og:description when a name="description" meta tag is absent', () => {
    const html = `
      <html><head>
        <meta property="og:description" content="Open graph description.">
      </head><body></body></html>
    `;
    const report = AuditReport.fromHtml(html, baseMeta);
    expect(report.metaDescription).toBe('Open graph description.');
  });

  test('counts multiple H1 tags rather than capping at one', () => {
    const html = `<html><body><h1>First</h1><h1>Second</h1><h1>Third</h1></body></html>`;
    const report = AuditReport.fromHtml(html, baseMeta);
    expect(report.h1Count).toBe(3);
  });

  // --- Failure / edge cases -------------------------------------------------

  test('handles a completely empty HTML string without throwing', () => {
    expect(() => AuditReport.fromHtml('', baseMeta)).not.toThrow();

    const report = AuditReport.fromHtml('', baseMeta);
    expect(report.pageTitle).toBeNull();
    expect(report.metaDescription).toBeNull();
    expect(report.h1Count).toBe(0);
    expect(report.imageCount).toBe(0);
    expect(report.imagesMissingAlt).toBe(0);
    expect(report.approximateWordCount).toBe(0);
  });

  test('handles malformed / unclosed HTML tags without throwing', () => {
    // Unclosed body-level tags (h1, img, p) and a missing </body></html> —
    // a common real-world case. Note: an *unclosed <title>* is intentionally
    // NOT used here, since per the HTML spec everything up to the next
    // </title> is treated as literal text (that's correct parser behavior,
    // not something this app needs to work around).
    const brokenHtml = `<html><head><title>Broken Page</title></head><body><h1>Oops<img src="x.jpg"><p>text`;

    expect(() => AuditReport.fromHtml(brokenHtml, baseMeta)).not.toThrow();

    const report = AuditReport.fromHtml(brokenHtml, baseMeta);
    expect(report.pageTitle).toBe('Broken Page');
    expect(report.h1Count).toBe(1);
    expect(report.imageCount).toBe(1);
    expect(report.imagesMissingAlt).toBe(1); // no alt attr on that img
  });

  test('attaches a warning field only when explicitly passed in meta', () => {
    const html = `<html><body><h1>Hi</h1></body></html>`;

    const withoutWarning = AuditReport.fromHtml(html, baseMeta);
    expect(withoutWarning.warning).toBeUndefined();

    const withWarning = AuditReport.fromHtml(html, {
      ...baseMeta,
      warning: 'Page responded with a non-2xx HTTP status.',
    });
    expect(withWarning.warning).toBe('Page responded with a non-2xx HTTP status.');
  });
});
