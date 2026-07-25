// tests/unit/urlValidator.test.js
//
// Unit tests for services/urlValidator.service.js — pure function, no
// network calls, so these run instantly and deterministically.

const { parseUrl } = require('../../src/services/urlValidator.service');

describe('parseUrl', () => {
  // --- Happy path ---------------------------------------------------------

  test('parses a well-formed https URL', () => {
    const result = parseUrl('https://example.com');
    expect(result).not.toBeNull();
    expect(result.toString()).toBe('https://example.com/');
  });

  test('parses a well-formed http URL', () => {
    const result = parseUrl('http://example.com/page');
    expect(result).not.toBeNull();
    expect(result.protocol).toBe('http:');
  });

  test('is forgiving of a missing scheme and assumes https', () => {
    const result = parseUrl('example.com');
    expect(result).not.toBeNull();
    expect(result.protocol).toBe('https:');
  });

  test('trims surrounding whitespace before parsing', () => {
    const result = parseUrl('   https://example.com   ');
    expect(result).not.toBeNull();
    expect(result.hostname).toBe('example.com');
  });

  // --- Failure cases -------------------------------------------------------

  test('rejects an empty string', () => {
    expect(parseUrl('')).toBeNull();
  });

  test('rejects null / undefined / non-string input', () => {
    expect(parseUrl(null)).toBeNull();
    expect(parseUrl(undefined)).toBeNull();
    expect(parseUrl(12345)).toBeNull();
  });

  test('rejects a string that is not a valid URL even after prefixing https://', () => {
    // "not a url" has a space in it, which makes it an invalid URL even
    // once the scheme is prepended.
    expect(parseUrl('not a url')).toBeNull();
  });

  test('rejects non-http(s) protocols like ftp:// or javascript:', () => {
    expect(parseUrl('ftp://example.com')).toBeNull();
    expect(parseUrl('javascript:alert(1)')).toBeNull();
  });
});
