const mongoose = require('mongoose');

const DonationSchema = new mongoose.Schema({
  receiptCode: { type: String, required: true, unique: true },
  studentId: { type: String, required: true },
  donorName: { type: String, required: true },
  itemType: { type: String, required: true }, // Textbooks, Uniforms, Sports Gear, Clothing, Stationary
  quantity: { type: Number, required: true },
  targetDrive: { type: String, required: true },
  dropOffLocation: { type: String, required: true },
  status: { type: String, default: 'Pledged', enum: ['Pledged', 'Received', 'Distributed'] }
}, { timestamps: true });

module.exports = mongoose.model('Donation', DonationSchema);
