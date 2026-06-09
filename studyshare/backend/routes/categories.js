const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');

// GET /categories
router.get('/', (req, res) => {
  db.all('SELECT * FROM categories ORDER BY name ASC', [], (err, rows) => {
    if (err) return res.status(500).json({ error: 'Failed to fetch categories.' });
    res.json({ categories: rows });
  });
});

// POST /categories (admin only)
router.post('/', authMiddleware, adminMiddleware, (req, res) => {
  const { name } = req.body;
  if (!name) return res.status(400).json({ error: 'Name is required.' });

  db.run('INSERT INTO categories (name) VALUES (?)', [name], function (err) {
    if (err) return res.status(500).json({ error: 'Failed to create category.' });
    res.status(201).json({ message: 'Category created.', id: this.lastID });
  });
});

module.exports = router;
