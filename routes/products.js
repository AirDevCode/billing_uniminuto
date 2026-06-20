const express = require('express');
const db = require('../db');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

router.get('/', authenticateToken, async (_req, res) => {
  try {
    return res.json(db.getProducts());
  } catch (error) {
    return res.status(500).json({
      message: 'No fue posible consultar los productos.',
      error: error.message
    });
  }
});

module.exports = router;
