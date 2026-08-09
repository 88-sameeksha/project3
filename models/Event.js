const mongoose = require('mongoose');

const EventSchema = new mongoose.Schema({
  title: { type: String, required: true },
  category: { type: String, required: true, enum: ['Waste Management', 'Tree Plantation', 'Donation Drive', 'Community Welfare'] },
  date: { type: String, required: true },
  time: { type: String, required: true },
  location: { type: String, required: true },
  description: { type: String, required: true },
  pointsReward: { type: Number, default: 50 },
  capacity: { type: Number, default: 30 },
  registeredVolunteers: [{
    studentId: String,
    studentName: String,
    role: String,
    registeredAt: { type: Date, default: Date.now }
  }],
  status: { type: String, default: 'Upcoming', enum: ['Upcoming', 'Ongoing', 'Completed'] }
}, { timestamps: true });

module.exports = mongoose.model('Event', EventSchema);
