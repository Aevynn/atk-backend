import express from "express";
import db from "../db.js";

const router = express.Router();

// REGISTER
router.post("/register", async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password)
    return res.status(400).json({ message: "Input tidak lengkap" });

  try {
    // Cek apakah username sudah ada
    const [rows] = await db.query(
      "SELECT * FROM users WHERE username = ?",
      [username]
    );

    if (rows.length > 0)
      return res.status(409).json({ message: "Username sudah digunakan" });

    // Masukkan user baru
    await db.query(
      "INSERT INTO users (username, password) VALUES (?, ?)",
      [username, password]
    );

    res.json({ message: "Registrasi berhasil" });
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err });
  }
});

// LOGIN
router.post("/login", async (req, res) => {
  const { username, password } = req.body;

  const [rows] = await db.query(
    "SELECT * FROM users WHERE username = ? AND password = ?",
    [username, password]
  );

  if (rows.length === 0)
    return res.status(401).json({ message: "Login gagal" });

  res.json({ message: "Login berhasil" });
});

export default router;
