// src/models/AuditReport.js
//
// Domain model for a page audit result. There's no database here — "model"
// means the thing that owns the shape of the data and the rules for turning
// raw HTML into that shape, kept separate from the controller (which only
// orchestrates request/response) and the fetch service (which only knows
// about the network).

const cheerio = require('cheerio');

class AuditReport {
  /**
   * @param {object} fields
   * @param {string} fields.url
   * @param {number} fields.httpStatus
   * @param {number} fields.responseTimeMs
   * @param {string|null} fields.pageTitle
   * @param {string|null} fields.metaDescription
   * @param {number} fields.h1Count
   * @param {number} fields.imageCount
   * @param {number} fields.imagesMissingAlt
   * @param {number} fields.approximateWordCount
   * @param {string} [fields.warning]
   */
  constructor(fields) {
    this.url = fields.url;
    this.httpStatus = fields.httpStatus;
    this.responseTimeMs = fields.responseTimeMs;
    this.pageTitle = fields.pageTitle;
    this.metaDescription = fields.metaDescription;
    this.h1Count = fields.h1Count;
    this.imageCount = fields.imageCount;
    this.imagesMissingAlt = fields.imagesMissingAlt;
    this.approximateWordCount = fields.approximateWordCount;
    if (fields.warning) this.warning = fields.warning;
  }

  /**
   * Build an AuditReport by parsing raw HTML with cheerio.
   *
   * @param {string} html
   * @param {{ finalUrl: string, status: number, elapsedMs: number, warning?: string }} meta
   * @returns {AuditReport}
   */
  static fromHtml(html, meta) {
    const $ = cheerio.load(html);

    const title = $('title').first().text().trim() || null;

    const metaDescription =
      $('meta[name="description"]').attr('content')?.trim() ||
      $('meta[property="og:description"]').attr('content')?.trim() ||
      null;

    const h1Count = $('h1').length;

    const images = $('img');
    let imagesMissingAlt = 0;
    images.each((_, el) => {
      const alt = $(el).attr('alt');
      // An explicit alt="" is a valid way to mark a decorative image, so we
      // only flag images where the attribute is absent altogether.
      if (alt === undefined) imagesMissingAlt++;
    });

    // Approximate word count: strip script/style, take visible text, split on whitespace.
    $('script, style, noscript').remove();
    const bodyText = $('body').text() || $.root().text();
    const words = bodyText.replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);

    return new AuditReport({
      url: meta.finalUrl,
      httpStatus: meta.status,
      responseTimeMs: meta.elapsedMs,
      pageTitle: title,
      metaDescription,
      h1Count,
      imageCount: images.length,
      imagesMissingAlt,
      approximateWordCount: words.length,
      warning: meta.warning,
    });
  }
}

module.exports = AuditReport;
