const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { authMiddleware } = require('../middleware/auth');
const { logger } = require('../middleware/errorHandler');

// GET /items — all active items (with search & filter)
router.get('/', (req, res) => {
  const { search, category, type, sort } = req.query;
  let query = `
    SELECT items.*, users.name as user_name, categories.name as category_name
    FROM items
    LEFT JOIN users ON items.user_id = users.id
    LEFT JOIN categories ON items.category_id = categories.id
    WHERE items.status = 'active'
  `;
  const params = [];

  if (search) {
    query += ' AND (items.title LIKE ? OR items.description LIKE ?)';
    params.push(`%${search}%`, `%${search}%`);
  }
  if (category) {
    query += ' AND items.category_id = ?';
    params.push(category);
  }
  if (type) {
    query += ' AND items.type = ?';
    params.push(type);
  }

  if (sort === 'oldest') {
    query += ' ORDER BY items.created_at ASC';
  } else {
    query += ' ORDER BY items.created_at DESC';
  }

  db.all(query, params, (err, rows) => {
    if (err) return res.status(500).json({ error: 'Failed to fetch items.' });
    res.json({ items: rows });
  });
});

// GET /items/:id — single item
router.get('/:id', (req, res) => {
  db.get(
    `SELECT items.*, users.name as user_name, categories.name as category_name
     FROM items
     LEFT JOIN users ON items.user_id = users.id
     LEFT JOIN categories ON items.category_id = categories.id
     WHERE items.id = ?`,
    [req.params.id],
    (err, row) => {
      if (err) return res.status(500).json({ error: 'Failed to fetch item.' });
      if (!row) return res.status(404).json({ error: 'Item not found.' });
      res.json({ item: row });
    }
  );
});

// POST /items — create item (auth required)
router.post('/', authMiddleware, (req, res) => {
  const { title, description, type, category_id } = req.body;
  if (!title || !type) {
    return res.status(400).json({ error: 'Title and type are required.' });
  }

  db.run(
    'INSERT INTO items (title, description, type, user_id, category_id) VALUES (?, ?, ?, ?, ?)',
    [title, description, type, req.user.id, category_id || null],
    function (err) {
      if (err) return res.status(500).json({ error: 'Failed to create item.' });
      logger('CREATE_ITEM', `User ${req.user.id} created item ${this.lastID}`);
      res.status(201).json({ message: 'Item created.', id: this.lastID });
    }
  );
});

// PUT /items/:id — update (owner only)
router.put('/:id', authMiddleware, (req, res) => {
  const { title, description, type, status, category_id } = req.body;

  db.get('SELECT * FROM items WHERE id = ?', [req.params.id], (err, item) => {
    if (err || !item) return res.status(404).json({ error: 'Item not found.' });
    if (item.user_id !== req.user.id && req.user.role === 'user') {
      return res.status(403).json({ error: 'Access denied.' });
    }

    db.run(
      'UPDATE items SET title=?, description=?, type=?, status=?, category_id=? WHERE id=?',
      [
        title || item.title,
        description || item.description,
        type || item.type,
        status || item.status,
        category_id || item.category_id,
        req.params.id
      ],
      (err) => {
        if (err) return res.status(500).json({ error: 'Failed to update item.' });
        res.json({ message: 'Item updated.' });
      }
    );
  });
});

// DELETE /items/:id — delete (owner or admin)
router.delete('/:id', authMiddleware, (req, res) => {
  db.get('SELECT * FROM items WHERE id = ?', [req.params.id], (err, item) => {
    if (err || !item) return res.status(404).json({ error: 'Item not found.' });
    if (item.user_id !== req.user.id && req.user.role === 'user') {
      return res.status(403).json({ error: 'Access denied.' });
    }

    db.run('DELETE FROM items WHERE id = ?', [req.params.id], (err) => {
      if (err) return res.status(500).json({ error: 'Failed to delete item.' });
      res.json({ message: 'Item deleted.' });
    });
  });
});

// GET /items/user/:userId — items by user
router.get('/user/:userId', (req, res) => {
  db.all(
    `SELECT items.*, categories.name as category_name FROM items
     LEFT JOIN categories ON items.category_id = categories.id
     WHERE items.user_id = ? ORDER BY items.created_at DESC`,
    [req.params.userId],
    (err, rows) => {
      if (err) return res.status(500).json({ error: 'Failed to fetch items.' });
      res.json({ items: rows });
    }
  );
});

module.exports = router;
