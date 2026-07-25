// src/routes/audit.routes.js
//
// Pure routing: maps HTTP method + path to a controller function.
// No business logic lives here.

const express = require('express');
const { auditUrl, healthCheck } = require('../controllers/audit.controller');

const router = express.Router();

router.post('/audit', auditUrl);
router.get('/health', healthCheck);

module.exports = router;
