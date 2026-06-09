const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { authMiddleware } = require('../middleware/auth');

// GET /messages/:userId — conversation with a user
router.get('/:userId', authMiddleware, (req, res) => {
  const myId = req.user.id;
  const otherId = req.params.userId;

  db.all(
    `SELECT messages.*, users.name as from_name FROM messages
     JOIN users ON messages.from_user_id = users.id
     WHERE (from_user_id = ? AND to_user_id = ?)
        OR (from_user_id = ? AND to_user_id = ?)
     ORDER BY created_at ASC`,
    [myId, otherId, otherId, myId],
    (err, rows) => {
      if (err) return res.status(500).json({ error: 'Failed to fetch messages.' });
      res.json({ messages: rows });
    }
  );
});

// POST /messages — send message
router.post('/', authMiddleware, (req, res) => {
  const { to_user_id, content } = req.body;
  if (!to_user_id || !content) {
    return res.status(400).json({ error: 'to_user_id and content are required.' });
  }

  db.run(
    'INSERT INTO messages (from_user_id, to_user_id, content) VALUES (?, ?, ?)',
    [req.user.id, to_user_id, content],
    function (err) {
      if (err) return res.status(500).json({ error: 'Failed to send message.' });
      res.status(201).json({ message: 'Sent.', id: this.lastID });
    }
  );
});

module.exports = router;
