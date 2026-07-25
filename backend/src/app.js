// src/app.js
//
// Builds and configures the Express app: global middleware, static frontend
// serving, API routes, SPA fallback, and the final error handler. Kept
// separate from server.js so the app can be imported and tested (e.g. with
// supertest) without actually binding to a port.

const path = require('path');
const fs = require('fs');
const express = require('express');
const cors = require('cors');

const auditRoutes = require('./routes/audit.routes');
const errorHandler = require('./middleware/errorHandler');

const app = express();

app.use(cors());
app.use(express.json());

// Serve the built React app (frontend/dist) if it exists. In dev, run the
// Vite dev server separately (npm run dev inside /frontend) instead — it
// proxies /api calls here, so this static block simply won't be hit.
const FRONTEND_DIST = path.join(__dirname, '..', '..', 'frontend', 'dist');
if (fs.existsSync(FRONTEND_DIST)) {
  app.use(express.static(FRONTEND_DIST));
}

app.use('/api', auditRoutes);

// SPA fallback: any non-API GET request serves the React app's index.html,
// so client-side routing (if added later) and direct URL loads both work.
app.get(/^\/(?!api).*/, (_req, res, next) => {
  const indexPath = path.join(FRONTEND_DIST, 'index.html');
  if (fs.existsSync(indexPath)) {
    res.sendFile(indexPath);
  } else {
    next();
  }
});

app.use(errorHandler);

module.exports = app;
