const express = require('express');
const jwt     = require('jsonwebtoken');
const Farmer  = require('../models/Farmer');
const { protect } = require('../middleware/auth');

const router = express.Router();

const signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '30d' });

// POST /api/farmers/register
router.post('/register', async (req, res) => {
  const { name, phone, password, state, district, place, acres, soilType, language } = req.body;

  if (!name || !phone || !password || !state || !district || !place || !acres || !soilType) {
    return res.status(400).json({ error: 'All fields are required' });
  }

  try {
    const exists = await Farmer.findOne({ phone });
    if (exists) return res.status(409).json({ error: 'Phone already registered. Please login.' });

    const farmer = await Farmer.create({ name, phone, password, state, district, place, acres, soilType, language: language || 'en' });
    const token  = signToken(farmer._id);

    res.status(201).json({
      token,
      farmer: {
        _id: farmer._id,
        name: farmer.name,
        phone: farmer.phone,
        state: farmer.state,
        district: farmer.district,
        place: farmer.place,
        acres: farmer.acres,
        soilType: farmer.soilType,
        language: farmer.language,
      },
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/farmers/login
router.post('/login', async (req, res) => {
  const { phone, password } = req.body;
  if (!phone || !password) return res.status(400).json({ error: 'Phone and password required' });

  try {
    const farmer = await Farmer.findOne({ phone }).select('+password');
    if (!farmer || !(await farmer.matchPassword(password))) {
      return res.status(401).json({ error: 'Invalid phone or password' });
    }
    const token = signToken(farmer._id);
    res.json({
      token,
      farmer: {
        _id: farmer._id,
        name: farmer.name,
        phone: farmer.phone,
        state: farmer.state,
        district: farmer.district,
        place: farmer.place,
        acres: farmer.acres,
        soilType: farmer.soilType,
        language: farmer.language,
      },
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/farmers/me  (protected)
router.get('/me', protect, (req, res) => {
  res.json({ farmer: req.farmer });
});

// PUT /api/farmers/me  (update profile)
router.put('/me', protect, async (req, res) => {
  try {
    const updated = await Farmer.findByIdAndUpdate(req.farmer._id, req.body, { new: true, runValidators: true });
    res.json({ farmer: updated });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

module.exports = router;
