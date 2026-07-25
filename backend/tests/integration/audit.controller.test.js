// tests/integration/audit.controller.test.js
//
// Integration tests for POST /api/audit, exercised through the real Express
// app (routes -> controller -> model) via supertest. `global.fetch` is
// mocked so these tests never touch the real network — fast, deterministic,
// and they still work in offline/CI environments.

const request = require('supertest');
const app = require('../../src/app');

function mockFetchOnce(impl) {
  global.fetch = jest.fn(impl);
}

afterEach(() => {
  jest.restoreAllMocks();
});

describe('POST /api/audit', () => {
  test('happy path: returns a full report for a valid HTML page', async () => {
    const html = `
      <html><head><title>Test Page</title>
      <meta name="description" content="A test page."></head>
      <body><h1>Hello</h1><img src="a.jpg" alt="pic"></body></html>
    `;

    mockFetchOnce(async () => ({
      ok: true,
      status: 200,
      url: 'https://example.com/',
      headers: { get: () => 'text/html; charset=utf-8' },
      body: {
        getReader: () => {
          let done = false;
          return {
            read: async () => {
              if (done) return { done: true, value: undefined };
              done = true;
              return { done: false, value: new TextEncoder().encode(html) };
            },
          };
        },
      },
    }));

    const res = await request(app)
      .post('/api/audit')
      .send({ url: 'example.com' })
      .set('Content-Type', 'application/json');

    expect(res.status).toBe(200);
    expect(res.body.pageTitle).toBe('Test Page');
    expect(res.body.h1Count).toBe(1);
    expect(res.body.httpStatus).toBe(200);
    expect(res.body.imagesMissingAlt).toBe(0);
  });

  // --- Failure case 1: invalid URL, never even reaches the network -------

  test('failure: invalid URL returns 400 without calling fetch', async () => {
    global.fetch = jest.fn();

    const res = await request(app)
      .post('/api/audit')
      .send({ url: 'not a url' })
      .set('Content-Type', 'application/json');

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('INVALID_URL');
    expect(global.fetch).not.toHaveBeenCalled();
  });

  // --- Failure case 2: non-HTML response ----------------------------------

  test('failure: non-HTML content-type returns 415', async () => {
    mockFetchOnce(async () => ({
      ok: true,
      status: 200,
      url: 'https://api.example.com/data.json',
      headers: { get: () => 'application/json' },
    }));

    const res = await request(app)
      .post('/api/audit')
      .send({ url: 'https://api.example.com/data.json' })
      .set('Content-Type', 'application/json');

    expect(res.status).toBe(415);
    expect(res.body.error).toBe('NON_HTML_RESPONSE');
  });

  // --- Failure case 3: network error / unreachable host -------------------

  test('failure: network error while fetching returns 502', async () => {
    mockFetchOnce(async () => {
      throw new Error('getaddrinfo ENOTFOUND example-nonexistent-domain.invalid');
    });

    const res = await request(app)
      .post('/api/audit')
      .send({ url: 'https://example-nonexistent-domain.invalid' })
      .set('Content-Type', 'application/json');

    expect(res.status).toBe(502);
    expect(res.body.error).toBe('NETWORK_ERROR');
  });

  test('a 404 page is still parsed and returned with a warning, not treated as a hard failure', async () => {
    const html = `<html><head><title>Not Found</title></head><body><h1>404</h1></body></html>`;

    mockFetchOnce(async () => ({
      ok: false,
      status: 404,
      url: 'https://example.com/missing',
      headers: { get: () => 'text/html' },
      body: {
        getReader: () => {
          let done = false;
          return {
            read: async () => {
              if (done) return { done: true, value: undefined };
              done = true;
              return { done: false, value: new TextEncoder().encode(html) };
            },
          };
        },
      },
    }));

    const res = await request(app)
      .post('/api/audit')
      .send({ url: 'https://example.com/missing' })
      .set('Content-Type', 'application/json');

    expect(res.status).toBe(200);
    expect(res.body.httpStatus).toBe(404);
    expect(res.body.warning).toMatch(/non-2xx/i);
  });
});

describe('GET /api/health', () => {
  test('returns ok: true', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true });
  });
});
