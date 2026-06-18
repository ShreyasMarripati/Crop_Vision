const express = require('express');
const axios   = require('axios');

const router  = express.Router();
const ML_URL  = process.env.ML_SERVICE_URL || 'http://localhost:5001';

// GET /api/data/states
router.get('/states', async (req, res) => {
  try {
    const r = await axios.get(`${ML_URL}/states`);
    res.json(r.data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/data/districts?state=Telangana
router.get('/districts', async (req, res) => {
  try {
    const state = req.query.state || '';
    const r = await axios.get(`${ML_URL}/districts?state=${encodeURIComponent(state)}`);
    res.json(r.data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/data/weather?city=Adilabad
router.get('/weather', async (req, res) => {
  try {
    const city = req.query.city || 'Hyderabad';
    const r = await axios.get(`${ML_URL}/weather?city=${encodeURIComponent(city)}`);
    res.json(r.data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
