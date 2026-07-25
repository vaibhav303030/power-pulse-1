// server.js
//
// Entry point. Boots the Express app defined in src/app.js and starts
// listening. Kept minimal on purpose — all actual setup lives in app.js.

const app = require('./src/app');

const PORT = process.env.PORT || 3001;

app.listen(PORT, () => {
  console.log(`Page Pulse server running on http://localhost:${PORT}`);
});
