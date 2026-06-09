require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { errorHandler } = require('./middleware/errorHandler');

// Init DB (creates tables)
require('./config/database');

const app = express();

app.use(cors());
app.use(express.json());

// Routes
app.use('/auth', require('./routes/auth'));
app.use('/items', require('./routes/items'));
app.use('/requests', require('./routes/requests'));
app.use('/messages', require('./routes/messages'));
app.use('/categories', require('./routes/categories'));

// Health check
app.get('/', (req, res) => res.json({ message: '📚 StudyShare API is running' }));

// Global error handler
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});
