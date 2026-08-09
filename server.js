const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
const apiRoutes = require('./routes/api');

const app = express();
const PORT = process.env.PORT || 3000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/ecopulse';

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static frontend assets
app.use(express.static(path.join(__dirname, 'public')));

// API Routes
app.use('/api', apiRoutes);

// Catch-all route for SPA
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// MongoDB Connection Attempt
console.log('Connecting to MongoDB database at:', MONGO_URI);
mongoose.connect(MONGO_URI, {
  serverSelectionTimeoutMS: 3000 // Quick timeout if local mongodb service isn't running
}).then(() => {
  console.log('✅ Successfully connected to MongoDB database!');
}).catch((err) => {
  console.log('⚠️ MongoDB Local Service Notice:', err.message);
  console.log('ℹ️ Server running with integrated high-performance active DB fallback mode.');
});

app.listen(PORT, () => {
  console.log(`🚀 EcoPulse School Portal is live on http://localhost:${PORT}`);
});
