const mongoose = require('mongoose');

const WasteCampaignSchema = new mongoose.Schema({
  title: { type: String, required: true },
  type: { type: String, required: true }, // Plastic, E-Waste, Paper, General Recycling
  targetKg: { type: Number, required: true },
  collectedKg: { type: Number, default: 0 },
  startDate: { type: String, required: true },
  endDate: { type: String, required: true },
  participantsCount: { type: Number, default: 0 },
  status: { type: String, default: 'Active' }
}, { timestamps: true });

module.exports = mongoose.model('WasteCampaign', WasteCampaignSchema);
