// routes/auth.js
const express = require('express');
const db = require('../db');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const router = express.Router();

const JWT_SECRET = process.env.JWT_SECRET || 'please_change_this';

router.post('/register', async (req, res) => {
  const { name, username, password, email } = req.body;
  if (!username || !password) return res.status(400).json({ error: 'username/password required' });
  try {
    const check = await db.query('SELECT id FROM users WHERE username=$1', [username]);
    if (check.rowCount) return res.status(400).json({ error: 'username exists' });

    const hash = await bcrypt.hash(password, 10);
    const q = await db.query(
      'INSERT INTO users (name, username, password, email) VALUES ($1,$2,$3,$4) RETURNING id,name,username,email',
      [name, username, hash, email]
    );
    res.json({ success: true, user: q.rows[0] });
  } catch (e) { console.error(e); res.status(500).json({ error: e.message }); }
});

router.post('/login', async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) return res.status(400).json({ error: 'username/password required' });
  try {
    const q = await db.query('SELECT id, name, username, password FROM users WHERE username=$1', [username]);
    if (!q.rowCount) return res.status(401).json({ error: 'invalid credentials' });

    const user = q.rows[0];
    const ok = await bcrypt.compare(password, user.password);
    if (!ok) return res.status(401).json({ error: 'invalid credentials' });

    const token = jwt.sign({ userId: user.id, username: user.username, name: user.name }, JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, user: { id: user.id, username: user.username, name: user.name } });
  } catch (e) { console.error(e); res.status(500).json({ error: e.message }); }
});

// protected endpoint to fetch current user by token
router.get('/me', async (req, res) => {
  const auth = req.headers.authorization;
  if (!auth) return res.status(401).json({ error: 'no token' });
  const token = auth.split(' ')[1];
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    res.json({ user: { id: payload.userId, username: payload.username, name: payload.name } });
  } catch (e) { res.status(401).json({ error: 'invalid token' }); }
});

module.exports = router;
