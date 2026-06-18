require('dotenv').config();
const express = require('express');
const cors    = require('cors');
const morgan  = require('morgan');
const connectDB = require('./config/db');

const app = express();

// ── DB ─────────────────────────────────────────────────────────
connectDB();

// ── Middleware ─────────────────────────────────────────────────
app.use(cors({ origin: ['http://localhost:3000', 'http://localhost:5173'] }));
app.use(express.json());
app.use(morgan('dev'));

// ── Routes ─────────────────────────────────────────────────────
app.use('/api/farmers',  require('./routes/farmerRoutes'));
app.use('/api/predict',  require('./routes/predictionRoutes'));
app.use('/api/data',     require('./routes/dataRoutes'));

app.get('/', (req, res) => res.json({ message: 'Smart Agri API running' }));

// ── Error handler ──────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: err.message });
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`[Server] Running on port ${PORT}`));
