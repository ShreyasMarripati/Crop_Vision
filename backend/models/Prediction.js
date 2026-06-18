const mongoose = require('mongoose');

const PredictionSchema = new mongoose.Schema({
  farmer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Farmer',
    required: true,
  },
  district:  { type: String, required: true },
  season:    { type: String, enum: ['kharif','rabi','zaid'], required: true },
  acres:     { type: Number, required: true },
  soilType:  { type: String, required: true },
  weather:   { type: Object },
  result:    { type: Object, required: true },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('Prediction', PredictionSchema);
