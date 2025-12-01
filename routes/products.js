// routes/products.js
const express = require('express');
const db = require('../db');
const router = express.Router();

router.get('/', async (req, res) => {
  const q = await db.query('SELECT id,name,description,price,stock FROM products ORDER BY id');
  res.json(q.rows);
});

router.get('/:id', async (req, res) => {
  const id = parseInt(req.params.id);
  const q = await db.query('SELECT id,name,description,price,stock FROM products WHERE id=$1', [id]);
  if (!q.rowCount) return res.status(404).json({ error: 'not found' });
  res.json(q.rows[0]);
});

// optional: add product (in prod protect with auth)
router.post('/', async (req, res) => {
  const { name, description, price, stock } = req.body;
  const q = await db.query('INSERT INTO products (name, description, price, stock) VALUES ($1,$2,$3,$4) RETURNING id', [name, description, price, stock]);
  res.json({ success: true, id: q.rows[0].id });
});

module.exports = router;
