const mongoose = require('mongoose');

const StudentSchema = new mongoose.Schema({
  studentId: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  gradeClass: { type: String, default: 'Grade 10-A' },
  role: { type: String, default: 'Student' },
  avatar: { type: String, default: '🌱' },
  ecoPoints: { type: Number, default: 0 },
  level: { type: String, default: 'Eco Seedling' },
  volunteerHours: { type: Number, default: 0 },
  treesPlanted: { type: Number, default: 0 },
  itemsDonated: { type: Number, default: 0 },
  wasteSortedKg: { type: Number, default: 0 },
  badges: [{ type: String, default: ['Eco Seedling'] }],
  activityLog: [{
    action: String,
    points: Number,
    date: { type: Date, default: Date.now }
  }]
}, { timestamps: true });

module.exports = mongoose.model('Student', StudentSchema);
