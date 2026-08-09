const mongoose = require('mongoose');

const TeacherSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  department: { type: String, default: 'Environmental Science & Welfare Board' },
  role: { type: String, default: 'Teacher' },
  avatar: { type: String, default: '👨‍🏫' },
  badges: [{ type: String, default: ['Teacher Admin'] }]
}, { timestamps: true });

module.exports = mongoose.model('Teacher', TeacherSchema);
