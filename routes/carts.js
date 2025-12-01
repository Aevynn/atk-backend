// routes/cart.js
const express = require('express');
const db = require('../db');
const jwt = require('jsonwebtoken');
const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'please_change_this';

function authMiddleware(req, res, next) {
  const auth = req.headers.authorization;
  if (!auth) return res.status(401).json({ error: 'no token' });
  const token = auth.split(' ')[1];
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    req.userId = payload.userId;
    next();
  } catch (e) { res.status(401).json({ error: 'invalid token' }); }
}

router.get('/', authMiddleware, async (req, res) => {
  const q = await db.query(
    `SELECT c.product_id, c.qty, p.name, p.price
     FROM cart_items c JOIN products p ON c.product_id = p.id
     WHERE c.user_id = $1`, [req.userId]);
  res.json(q.rows);
});

router.post('/add', authMiddleware, async (req, res) => {
  const { product_id, qty = 1 } = req.body;
  // check existing
  const ex = await db.query('SELECT id, qty FROM cart_items WHERE user_id=$1 AND product_id=$2', [req.userId, product_id]);
  if (ex.rowCount) {
    const id = ex.rows[0].id;
    const newq = ex.rows[0].qty + qty;
    await db.query('UPDATE cart_items SET qty=$1 WHERE id=$2', [newq, id]);
    return res.json({ success: true });
  }
  await db.query('INSERT INTO cart_items (user_id, product_id, qty) VALUES ($1,$2,$3)', [req.userId, product_id, qty]);
  res.json({ success: true });
});

router.post('/remove', authMiddleware, async (req, res) => {
  const { product_id } = req.body;
  await db.query('DELETE FROM cart_items WHERE user_id=$1 AND product_id=$2', [req.userId, product_id]);
  res.json({ success: true });
});

router.post('/clear', authMiddleware, async (req, res) => {
  await db.query('DELETE FROM cart_items WHERE user_id=$1', [req.userId]);
  res.json({ success: true });
});

module.exports = router;
