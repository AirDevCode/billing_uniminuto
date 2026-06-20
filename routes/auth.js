const express = require('express');
const jwt = require('jsonwebtoken');
const db = require('../db');

const router = express.Router();

router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: 'Email y password son obligatorios.' });
  }

  try {
    const client = db.findClientByEmail(email);

    if (!client || client.password !== password) {
      return res.status(401).json({ message: 'Credenciales invalidas.' });
    }

    const token = jwt.sign(
      {
        id: client.id,
        email: client.email,
        name: client.name,
        lastName: client.last_name
      },
      process.env.JWT_SECRET || 'dev-secret',
      { expiresIn: '8h' }
    );

    return res.json({
      token,
      client: {
        id: client.id,
        documentType: client.document_type,
        document: client.document,
        name: client.name,
        lastName: client.last_name,
        email: client.email
      }
    });
  } catch (error) {
    return res.status(500).json({
      message: 'No fue posible iniciar sesion.',
      error: error.message
    });
  }
});

module.exports = router;
