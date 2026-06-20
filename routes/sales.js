const express = require('express');
const db = require('../db');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

router.get('/', authenticateToken, async (req, res) => {
  try {
    return res.json(db.getSalesByClientId(req.user.id));
  } catch (error) {
    return res.status(500).json({
      message: 'No fue posible consultar las facturas.',
      error: error.message
    });
  }
});

router.post('/', authenticateToken, async (req, res) => {
  const { items } = req.body;

  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ message: 'Debes enviar al menos un producto.' });
  }

  try {
    const result = db.createSale(req.user.id, items);

    return res.status(201).json({
      message: 'Factura creada correctamente.',
      saleId: result.saleId,
      total: result.total,
      totalProducts: result.totalProducts
    });
  } catch (error) {
    return res.status(400).json({
      message: 'No fue posible crear la factura.',
      error: error.message
    });
  }
});

module.exports = router;
