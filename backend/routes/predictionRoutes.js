const express    = require('express');
const axios      = require('axios');
const Prediction = require('../models/Prediction');
const { protect } = require('../middleware/auth');

const router = express.Router();
const ML_URL  = process.env.ML_SERVICE_URL || 'http://localhost:5001';

// POST /api/predict   (protected)
router.post('/', protect, async (req, res) => {
  const { district, season, soilType, acres, city } = req.body;

  if (!district || !season || !acres) {
    return res.status(400).json({ error: 'district, season and acres are required' });
  }

  try {
    // Call Python ML service
    const mlResp = await axios.post(`${ML_URL}/predict`, {
      district,
      season,
      soilType: soilType || 'neutral',
      acres:    parseFloat(acres),
    });
    const mlData = mlResp.data;
    if (mlData.error) return res.status(404).json(mlData);

    // Fetch live weather from ML service
    let weather = null;
    try {
      const wResp = await axios.get(`${ML_URL}/weather?city=${encodeURIComponent(city || district)}`);
      weather = wResp.data;
    } catch (_) {}

    mlData.weather = weather;

    // Save to MongoDB
    const saved = await Prediction.create({
      farmer:   req.farmer._id,
      district,
      season,
      acres:    parseFloat(acres),
      soilType: soilType || mlData.soil?.type || 'neutral',
      weather,
      result:   mlData,
    });

    mlData.prediction_id = saved._id;
    res.json(mlData);
  } catch (err) {
    console.error('[Predict]', err.message);
    res.status(500).json({ error: 'Prediction failed: ' + err.message });
  }
});

// GET /api/predict/history   (protected)
router.get('/history', protect, async (req, res) => {
  try {
    const history = await Prediction.find({ farmer: req.farmer._id })
      .select('district season acres soilType result.best_crop result.recommendations createdAt')
      .sort({ createdAt: -1 })
      .limit(10);
    res.json({ history });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/predict/:id
router.get('/:id', protect, async (req, res) => {
  try {
    const pred = await Prediction.findOne({ _id: req.params.id, farmer: req.farmer._id });
    if (!pred) return res.status(404).json({ error: 'Not found' });
    res.json(pred);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
