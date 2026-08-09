const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { type: String, required: true, enum: ['Student', 'Teacher'] },
  gradeClass: { type: String, default: 'Grade 10' },
  department: { type: String, default: 'Environmental Science' },
  avatar: { type: String, default: '🌱' },
  ecoPoints: { type: Number, default: 0 },
  level: { type: String, default: 'Eco Seedling' },
  volunteerHours: { type: Number, default: 0 },
  treesPlanted: { type: Number, default: 0 },
  itemsDonated: { type: Number, default: 0 },
  wasteSortedKg: { type: Number, default: 0 },
  badges: [{ type: String }],
  activityLog: [{
    action: String,
    points: Number,
    date: { type: Date, default: Date.now }
  }]
}, { timestamps: true });

module.exports = mongoose.model('User', UserSchema);
