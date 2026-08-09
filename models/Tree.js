const mongoose = require('mongoose');

const TreeSchema = new mongoose.Schema({
  treeTag: { type: String, required: true, unique: true },
  species: { type: String, required: true },
  location: { type: String, required: true },
  plantedDate: { type: String, required: true },
  adoptedBy: { type: String, default: 'Unadopted' },
  adoptedStudentId: { type: String, default: null },
  growthStage: { type: String, default: 'Sapling', enum: ['Sapling', 'Young Tree', 'Flowering', 'Mature Tree'] },
  waterLevel: { type: Number, default: 75, min: 0, max: 100 },
  lastWatered: { type: Date, default: Date.now },
  totalWaterings: { type: Number, default: 1 }
}, { timestamps: true });

module.exports = mongoose.model('Tree', TreeSchema);
