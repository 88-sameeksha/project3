const mongoose = require('mongoose');

const CertificateSchema = new mongoose.Schema({
  certificateId: { type: String, required: true, unique: true },
  studentName: { type: String, required: true },
  studentId: { type: String, required: true },
  eventTitle: { type: String, required: true },
  role: { type: String, default: 'Eco Volunteer Participant' },
  pointsEarned: { type: Number, default: 50 },
  issueDate: { type: String, required: true },
  verificationHash: { type: String, required: true }
}, { timestamps: true });

module.exports = mongoose.model('Certificate', CertificateSchema);
