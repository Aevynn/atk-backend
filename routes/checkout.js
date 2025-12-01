// routes/checkout.js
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

router.post('/', authMiddleware, async (req, res) => {
  // get cart items
  const cart = await db.query(
    `SELECT c.product_id, c.qty, p.price
     FROM cart_items c JOIN products p ON c.product_id=p.id
     WHERE c.user_id=$1`, [req.userId]);
  if (!cart.rowCount) return res.status(400).json({ error: 'cart empty' });

  // compute total and create order
  let total = 0;
  for (const row of cart.rows) total += Number(row.price) * Number(row.qty);

  const order = await db.query('INSERT INTO orders (user_id, total, status) VALUES ($1,$2,$3) RETURNING id', [req.userId, total, 'PAID']);
  const orderId = order.rows[0].id;

  const insertOI = `INSERT INTO order_items (order_id, product_id, qty, price) VALUES ($1,$2,$3,$4)`;
  for (const row of cart.rows) {
    await db.query(insertOI, [orderId, row.product_id, row.qty, row.price]);
    // reduce stock
    await db.query('UPDATE products SET stock = stock - $1 WHERE id = $2', [row.qty, row.product_id]);
  }

  // clear cart
  await db.query('DELETE FROM cart_items WHERE user_id=$1', [req.userId]);

  res.json({ success: true, order_id: orderId, total });
});

module.exports = router;
