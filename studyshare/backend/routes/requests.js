const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { authMiddleware } = require('../middleware/auth');
const { logger } = require('../middleware/errorHandler');

// POST /requests — create request
router.post('/', authMiddleware, (req, res) => {
  const { item_id, message } = req.body;
  if (!item_id) return res.status(400).json({ error: 'item_id is required.' });

  // prevent owner from requesting own item
  db.get('SELECT * FROM items WHERE id = ?', [item_id], (err, item) => {
    if (err || !item) return res.status(404).json({ error: 'Item not found.' });
    if (item.user_id === req.user.id) {
      return res.status(400).json({ error: 'Cannot request your own item.' });
    }

    // check duplicate
    db.get(
      'SELECT * FROM requests WHERE item_id = ? AND from_user_id = ?',
      [item_id, req.user.id],
      (err, existing) => {
        if (existing) return res.status(409).json({ error: 'Already requested.' });

        db.run(
          'INSERT INTO requests (item_id, from_user_id, message) VALUES (?, ?, ?)',
          [item_id, req.user.id, message || ''],
          function (err) {
            if (err) return res.status(500).json({ error: 'Failed to create request.' });
            logger('CREATE_REQUEST', `User ${req.user.id} requested item ${item_id}`);
            res.status(201).json({ message: 'Request sent.', id: this.lastID });
          }
        );
      }
    );
  });
});

// GET /requests — requests for current user's items
router.get('/', authMiddleware, (req, res) => {
  db.all(
    `SELECT requests.*, items.title as item_title, users.name as from_user_name
     FROM requests
     JOIN items ON requests.item_id = items.id
     JOIN users ON requests.from_user_id = users.id
     WHERE items.user_id = ?
     ORDER BY requests.created_at DESC`,
    [req.user.id],
    (err, rows) => {
      if (err) return res.status(500).json({ error: 'Failed to fetch requests.' });
      res.json({ requests: rows });
    }
  );
});

// GET /requests/my — requests I sent
router.get('/my', authMiddleware, (req, res) => {
  db.all(
    `SELECT requests.*, items.title as item_title, users.name as owner_name
     FROM requests
     JOIN items ON requests.item_id = items.id
     JOIN users ON items.user_id = users.id
     WHERE requests.from_user_id = ?
     ORDER BY requests.created_at DESC`,
    [req.user.id],
    (err, rows) => {
      if (err) return res.status(500).json({ error: 'Failed to fetch requests.' });
      res.json({ requests: rows });
    }
  );
});

// PUT /requests/:id — accept/reject (item owner only)
router.put('/:id', authMiddleware, (req, res) => {
  const { status } = req.body;
  if (!['accepted', 'rejected'].includes(status)) {
    return res.status(400).json({ error: 'Status must be accepted or rejected.' });
  }

  db.get(
    `SELECT requests.*, items.user_id as owner_id FROM requests
     JOIN items ON requests.item_id = items.id
     WHERE requests.id = ?`,
    [req.params.id],
    (err, request) => {
      if (err || !request) return res.status(404).json({ error: 'Request not found.' });
      if (request.owner_id !== req.user.id) {
        return res.status(403).json({ error: 'Access denied.' });
      }

      db.run('UPDATE requests SET status = ? WHERE id = ?', [status, req.params.id], (err) => {
        if (err) return res.status(500).json({ error: 'Failed to update request.' });
        res.json({ message: `Request ${status}.` });
      });
    }
  );
});

// DELETE /requests/:id
router.delete('/:id', authMiddleware, (req, res) => {
  db.get('SELECT * FROM requests WHERE id = ?', [req.params.id], (err, request) => {
    if (err || !request) return res.status(404).json({ error: 'Request not found.' });
    if (request.from_user_id !== req.user.id && req.user.role === 'user') {
      return res.status(403).json({ error: 'Access denied.' });
    }

    db.run('DELETE FROM requests WHERE id = ?', [req.params.id], (err) => {
      if (err) return res.status(500).json({ error: 'Failed to delete request.' });
      res.json({ message: 'Request deleted.' });
    });
  });
});

module.exports = router;
