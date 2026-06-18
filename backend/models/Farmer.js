const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const FarmerSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
  },
  phone: {
    type: String,
    required: [true, 'Phone is required'],
    unique: true,
    trim: true,
    match: [/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number'],
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: 4,
    select: false,
  },
  state: { type: String, required: true, trim: true },
  district: { type: String, required: true, trim: true },
  place: { type: String, required: true, trim: true },
  acres: { type: Number, required: true, min: 0.1 },
  soilType: {
    type: String,
    enum: ['acidic', 'neutral', 'alkaline'],
    default: 'neutral',
  },
  language: { type: String, default: 'en' },
  createdAt: { type: Date, default: Date.now },
});

// Hash password before save
FarmerSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

// Check password
FarmerSchema.methods.matchPassword = async function (entered) {
  return await bcrypt.compare(entered, this.password);
};

module.exports = mongoose.model('Farmer', FarmerSchema);
