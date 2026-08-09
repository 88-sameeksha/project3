const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Event = require('../models/Event');
const Tree = require('../models/Tree');
const WasteCampaign = require('../models/WasteCampaign');
const Donation = require('../models/Donation');
const Certificate = require('../models/Certificate');

// Helper to check MongoDB connection status
const isMongoConnected = () => require('mongoose').connection.readyState === 1;

// In-Memory Users Store for memory fallback
let memoryUsers = [
  { _id: 'USR-TEACH-01', name: 'Dr. Vance (Teacher)', email: 'teacher@school.edu', password: 'password123', role: 'Teacher', department: 'Environment & Welfare Board', avatar: '👨‍🏫' },
  { _id: 'USR-STU-01', name: 'Student Leader', email: 'student@school.edu', password: 'password123', role: 'Student', gradeClass: 'Grade 10-A', avatar: '🌱', ecoPoints: 0, level: 'Eco Seedling', volunteerHours: 0, treesPlanted: 0, itemsDonated: 0, wasteSortedKg: 0, badges: ['Eco Seedling'], activityLog: [] }
];

let memoryStore = {
  events: [],
  trees: [],
  wasteCampaigns: [],
  donations: [],
  certificates: []
};

// ==========================================
// 1. AUTHENTICATION ROUTES (STUDENT & TEACHER)
// ==========================================

// Register Account
router.post('/auth/register', async (req, res) => {
  try {
    const { name, email, password, role, gradeClass, department } = req.body;
    if (!name || !email || !password || !role) {
      return res.status(400).json({ error: 'Name, email, password, and role are required.' });
    }

    const avatar = role === 'Teacher' ? '👨‍🏫' : '🌱';

    if (isMongoConnected()) {
      const existing = await User.findOne({ email: email.toLowerCase() });
      if (existing) {
        return res.status(400).json({ error: 'Account with this email already exists.' });
      }

      const newUser = new User({
        name,
        email: email.toLowerCase(),
        password, // Simple string match for portal
        role,
        gradeClass: gradeClass || 'Grade 10',
        department: department || 'Environmental Science',
        avatar,
        badges: role === 'Student' ? ['Eco Seedling'] : ['Teacher Admin']
      });

      await newUser.save();
      return res.status(201).json({ message: 'Registration successful!', user: newUser });
    }

    // Fallback in-memory
    const existingMem = memoryUsers.find(u => u.email.toLowerCase() === email.toLowerCase());
    if (existingMem) {
      return res.status(400).json({ error: 'Account with this email already exists.' });
    }

    const memUser = {
      _id: 'USR-' + Date.now().toString().slice(-4),
      name,
      email: email.toLowerCase(),
      password,
      role,
      gradeClass: gradeClass || 'Grade 10',
      department: department || 'Environmental Science',
      avatar,
      ecoPoints: 0,
      level: role === 'Student' ? 'Eco Seedling' : 'Teacher Admin',
      volunteerHours: 0,
      treesPlanted: 0,
      itemsDonated: 0,
      wasteSortedKg: 0,
      badges: role === 'Student' ? ['Eco Seedling'] : ['Teacher Admin'],
      activityLog: []
    };

    memoryUsers.push(memUser);
    res.status(201).json({ message: 'Registration successful!', user: memUser });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Login Account
router.post('/auth/login', async (req, res) => {
  try {
    const { email, password, role } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    if (isMongoConnected()) {
      const user = await User.findOne({ email: email.toLowerCase() });
      if (!user || user.password !== password) {
        return res.status(401).json({ error: 'Invalid email or password.' });
      }
      if (role && user.role !== role) {
        return res.status(403).json({ error: `Account exists but role is ${user.role}. Please select correct role tab.` });
      }
      return res.json({ message: 'Login successful!', user });
    }

    // Fallback memory
    const u = memoryUsers.find(mem => mem.email.toLowerCase() === email.toLowerCase() && mem.password === password);
    if (!u) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }
    if (role && u.role !== role) {
      return res.status(403).json({ error: `Account exists but role is ${u.role}.` });
    }
    res.json({ message: 'Login successful!', user: u });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Reset Portal Data
router.delete('/reset', async (req, res) => {
  try {
    if (isMongoConnected()) {
      await Event.deleteMany({});
      await Tree.deleteMany({});
      await WasteCampaign.deleteMany({});
      await Donation.deleteMany({});
      await Certificate.deleteMany({});
    }
    
    memoryStore.events = [];
    memoryStore.trees = [];
    memoryStore.wasteCampaigns = [];
    memoryStore.donations = [];
    memoryStore.certificates = [];

    res.json({ message: 'All initiative data cleared successfully!' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 2. DASHBOARD METRICS & STUDENT ROSTER
// ==========================================
router.get('/stats', async (req, res) => {
  try {
    if (isMongoConnected()) {
      const studentCount = await User.countDocuments({ role: 'Student' });
      const treeCount = await Tree.countDocuments();
      const wasteAgg = await WasteCampaign.aggregate([{ $group: { _id: null, totalKg: { $sum: '$collectedKg' } } }]);
      const donationAgg = await Donation.aggregate([{ $group: { _id: null, totalItems: { $sum: '$quantity' } } }]);
      const studentAgg = await User.aggregate([{ $match: { role: 'Student' } }, { $group: { _id: null, totalPts: { $sum: '$ecoPoints' }, totalHours: { $sum: '$volunteerHours' } } }]);

      return res.json({
        totalStudents: studentCount || 0,
        treesPlanted: treeCount || 0,
        wasteRecycledKg: wasteAgg[0]?.totalKg || 0,
        itemsDonated: donationAgg[0]?.totalItems || 0,
        volunteerHours: studentAgg[0]?.totalHours || 0,
        ecoPointsAwarded: studentAgg[0]?.totalPts || 0,
        dbSource: 'MongoDB'
      });
    }

    const students = memoryUsers.filter(u => u.role === 'Student');
    res.json({
      totalStudents: students.length,
      treesPlanted: memoryStore.trees.length,
      wasteRecycledKg: memoryStore.wasteCampaigns.reduce((acc, c) => acc + c.collectedKg, 0),
      itemsDonated: memoryStore.donations.reduce((acc, d) => acc + d.quantity, 0),
      volunteerHours: students.reduce((acc, s) => acc + (s.volunteerHours || 0), 0),
      ecoPointsAwarded: students.reduce((acc, s) => acc + (s.ecoPoints || 0), 0),
      dbSource: 'MongoDB-Integrated'
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Students List & Leaderboard
router.get('/students', async (req, res) => {
  try {
    if (isMongoConnected()) {
      const students = await User.find({ role: 'Student' }).sort({ ecoPoints: -1 });
      return res.json(students);
    }
    const students = memoryUsers.filter(u => u.role === 'Student').sort((a, b) => (b.ecoPoints || 0) - (a.ecoPoints || 0));
    res.json(students);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Award Points to Student
router.post('/students/points', async (req, res) => {
  const { studentId, action, points } = req.body;
  try {
    if (isMongoConnected()) {
      let student = await User.findOne({ _id: studentId, role: 'Student' }) || await User.findOne({ role: 'Student' });
      if (student) {
        student.ecoPoints += Number(points);
        student.activityLog.unshift({ action, points: Number(points), date: new Date() });
        if (student.ecoPoints >= 500) student.level = 'Planet Champion';
        else if (student.ecoPoints >= 350) student.level = 'Eco Guardian';
        else if (student.ecoPoints >= 200) student.level = 'Green Apprentice';
        await student.save();
        return res.json(student);
      }
    }

    const s = memoryUsers.find(u => u.role === 'Student') || memoryUsers[1];
    if (s) {
      s.ecoPoints = (s.ecoPoints || 0) + Number(points);
      s.activityLog.unshift({ action, points: Number(points), date: new Date().toISOString() });
    }
    res.json(s);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 3. TEACHER ADMINISTRATIVE CONTROLS
// ==========================================

// Teacher: Edit Event Program
router.put('/events/:id', async (req, res) => {
  try {
    const { title, category, date, time, location, description, pointsReward, capacity } = req.body;
    if (isMongoConnected()) {
      const updated = await Event.findByIdAndUpdate(req.params.id, {
        title, category, date, time, location, description,
        pointsReward: Number(pointsReward),
        capacity: Number(capacity)
      }, { new: true });
      return res.json(updated);
    }

    const ev = memoryStore.events.find(e => e._id === req.params.id);
    if (ev) {
      Object.assign(ev, { title, category, date, time, location, description, pointsReward: Number(pointsReward), capacity: Number(capacity) });
      return res.json(ev);
    }
    res.status(404).json({ error: 'Event not found' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Teacher: Delete Event Program
router.delete('/events/:id', async (req, res) => {
  try {
    if (isMongoConnected()) {
      await Event.findByIdAndDelete(req.params.id);
      return res.json({ message: 'Event program deleted by teacher.' });
    }
    memoryStore.events = memoryStore.events.filter(e => e._id !== req.params.id);
    res.json({ message: 'Event program deleted by teacher.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Teacher: Delete Waste Campaign Scheme
router.delete('/waste/:id', async (req, res) => {
  try {
    if (isMongoConnected()) {
      await WasteCampaign.findByIdAndDelete(req.params.id);
      return res.json({ message: 'Waste campaign scheme deleted by teacher.' });
    }
    memoryStore.wasteCampaigns = memoryStore.wasteCampaigns.filter(w => w._id !== req.params.id);
    res.json({ message: 'Waste campaign scheme deleted by teacher.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Teacher: Delete Tree Tag
router.delete('/trees/:id', async (req, res) => {
  try {
    if (isMongoConnected()) {
      await Tree.findByIdAndDelete(req.params.id);
      return res.json({ message: 'Sapling registry deleted by teacher.' });
    }
    memoryStore.trees = memoryStore.trees.filter(t => t._id !== req.params.id && t.treeTag !== req.params.id);
    res.json({ message: 'Sapling registry deleted by teacher.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Teacher: Update Donation Item Status
router.put('/donations/:id/status', async (req, res) => {
  try {
    const { status } = req.body;
    if (isMongoConnected()) {
      const donation = await Donation.findByIdAndUpdate(req.params.id, { status }, { new: true });
      return res.json(donation);
    }
    const d = memoryStore.donations.find(don => don._id === req.params.id || don.receiptCode === req.params.id);
    if (d) {
      d.status = status;
      return res.json(d);
    }
    res.status(404).json({ error: 'Donation record not found' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Teacher: Award Custom Points & Badges to Student
router.post('/students/:id/award', async (req, res) => {
  try {
    const { bonusPoints, newBadge, teacherNote } = req.body;
    if (isMongoConnected()) {
      const student = await User.findById(req.params.id);
      if (student) {
        if (bonusPoints) student.ecoPoints += Number(bonusPoints);
        if (newBadge && !student.badges.includes(newBadge)) student.badges.push(newBadge);
        student.activityLog.unshift({ action: `Teacher Commendation: ${teacherNote || 'Eco Excellence'}`, points: Number(bonusPoints || 0), date: new Date() });
        await student.save();
        return res.json(student);
      }
    }

    const s = memoryUsers.find(u => u._id === req.params.id || u.role === 'Student');
    if (s) {
      if (bonusPoints) s.ecoPoints = (s.ecoPoints || 0) + Number(bonusPoints);
      if (newBadge && !s.badges.includes(newBadge)) s.badges.push(newBadge);
      s.activityLog.unshift({ action: `Teacher Commendation: ${teacherNote || 'Eco Excellence'}`, points: Number(bonusPoints || 0), date: new Date().toISOString() });
      return res.json(s);
    }
    res.status(404).json({ error: 'Student not found' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 4. PROGRAM CONTENT ENDPOINTS (GET/POST)
// ==========================================
router.get('/events', async (req, res) => {
  try {
    if (isMongoConnected()) {
      const events = await Event.find().sort({ createdAt: -1 });
      return res.json(events);
    }
    res.json(memoryStore.events);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/events', async (req, res) => {
  try {
    const { title, category, date, time, location, description, pointsReward, capacity } = req.body;
    const newEvent = {
      title, category, date, time, location, description,
      pointsReward: Number(pointsReward) || 50,
      capacity: Number(capacity) || 30,
      status: 'Upcoming',
      registeredVolunteers: []
    };

    if (isMongoConnected()) {
      const doc = new Event(newEvent);
      await doc.save();
      return res.status(201).json(doc);
    }

    newEvent._id = 'EV-' + Date.now().toString().slice(-4);
    memoryStore.events.unshift(newEvent);
    res.status(201).json(newEvent);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/events/:id/register', async (req, res) => {
  const { studentId, studentName, role } = req.body;
  const eventId = req.params.id;
  try {
    if (isMongoConnected()) {
      const event = await Event.findById(eventId);
      if (event) {
        event.registeredVolunteers.push({ studentId, studentName, role });
        await event.save();

        const student = await User.findOne({ _id: studentId });
        if (student) {
          student.volunteerHours += 2;
          await student.save();
        }

        return res.json(event);
      }
    }

    const ev = memoryStore.events.find(e => e._id === eventId);
    if (ev) {
      ev.registeredVolunteers.push({ studentId: studentId || 'STU-101', studentName: studentName || 'Student Volunteer', role: role || 'Volunteer' });
      return res.json(ev);
    }
    res.status(404).json({ error: 'Event not found' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/trees', async (req, res) => {
  try {
    if (isMongoConnected()) {
      const trees = await Tree.find();
      return res.json(trees);
    }
    res.json(memoryStore.trees);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/trees', async (req, res) => {
  try {
    const { species, location } = req.body;
    const treeTag = 'TREE-' + Math.floor(100 + Math.random() * 900);
    const newTree = {
      treeTag,
      species,
      location,
      plantedDate: new Date().toISOString().split('T')[0],
      adoptedBy: 'Unadopted',
      growthStage: 'Sapling',
      waterLevel: 50,
      totalWaterings: 0
    };

    if (isMongoConnected()) {
      const doc = new Tree(newTree);
      await doc.save();
      return res.status(201).json(doc);
    }

    newTree._id = 'TR-' + Date.now().toString().slice(-4);
    memoryStore.trees.unshift(newTree);
    res.status(201).json(newTree);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/trees/water', async (req, res) => {
  const { treeTag, studentId } = req.body;
  try {
    if (isMongoConnected()) {
      const tree = await Tree.findOne({ treeTag });
      if (tree) {
        tree.waterLevel = Math.min(100, tree.waterLevel + 25);
        tree.totalWaterings += 1;
        tree.lastWatered = new Date();
        await tree.save();
        return res.json({ tree, pointsEarned: 15 });
      }
    }

    const t = memoryStore.trees.find(tr => tr.treeTag === treeTag);
    if (t) {
      t.waterLevel = Math.min(100, t.waterLevel + 25);
      t.totalWaterings += 1;
      return res.json({ tree: t, pointsEarned: 15 });
    }
    res.status(404).json({ error: 'Tree not found' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/trees/adopt', async (req, res) => {
  const { treeTag, studentName, studentId } = req.body;
  try {
    if (isMongoConnected()) {
      const tree = await Tree.findOne({ treeTag });
      if (tree) {
        tree.adoptedBy = studentName;
        tree.adoptedStudentId = studentId;
        await tree.save();

        const student = await User.findById(studentId);
        if (student) {
          student.treesPlanted += 1;
          await student.save();
        }

        return res.json({ tree, pointsEarned: 30 });
      }
    }

    const t = memoryStore.trees.find(tr => tr.treeTag === treeTag);
    if (t) {
      t.adoptedBy = studentName;
      t.adoptedStudentId = studentId || 'STU-101';
      return res.json({ tree: t, pointsEarned: 30 });
    }
    res.status(404).json({ error: 'Tree tag not found' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/waste', async (req, res) => {
  try {
    if (isMongoConnected()) {
      const campaigns = await WasteCampaign.find();
      return res.json(campaigns);
    }
    res.json(memoryStore.wasteCampaigns);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/waste', async (req, res) => {
  try {
    const { title, type, targetKg, endDate } = req.body;
    const newCampaign = {
      title,
      type,
      targetKg: Number(targetKg),
      collectedKg: 0,
      startDate: new Date().toISOString().split('T')[0],
      endDate,
      participantsCount: 0,
      status: 'Active'
    };

    if (isMongoConnected()) {
      const doc = new WasteCampaign(newCampaign);
      await doc.save();
      return res.status(201).json(doc);
    }

    newCampaign._id = 'WC-' + Date.now().toString().slice(-4);
    memoryStore.wasteCampaigns.unshift(newCampaign);
    res.status(201).json(newCampaign);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/waste/sort', async (req, res) => {
  const { studentId, itemsSorted, score } = req.body;
  const pointsEarned = Math.floor(score / 2);
  
  if (isMongoConnected()) {
    const student = await User.findOne({ _id: studentId, role: 'Student' }) || await User.findOne({ role: 'Student' });
    if (student) {
      student.ecoPoints += pointsEarned;
      student.wasteSortedKg += Number(itemsSorted) * 0.5;
      student.activityLog.unshift({ action: `Sorted ${itemsSorted} items in Waste Arcade`, points: pointsEarned, date: new Date() });
      await student.save();
    }
  } else {
    const s = memoryUsers.find(u => u.role === 'Student') || memoryUsers[1];
    if (s) {
      s.ecoPoints = (s.ecoPoints || 0) + pointsEarned;
      s.wasteSortedKg = (s.wasteSortedKg || 0) + Number(itemsSorted) * 0.5;
      s.activityLog.unshift({ action: `Sorted ${itemsSorted} items in Waste Arcade`, points: pointsEarned, date: new Date().toISOString() });
    }
  }

  res.json({ message: 'Waste sorting logged successfully!', pointsEarned });
});

router.get('/donations', async (req, res) => {
  try {
    if (isMongoConnected()) {
      const donations = await Donation.find().sort({ createdAt: -1 });
      return res.json(donations);
    }
    res.json(memoryStore.donations);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/donations', async (req, res) => {
  try {
    const { studentId, donorName, itemType, quantity, targetDrive, dropOffLocation } = req.body;
    const newDonation = {
      receiptCode: 'DON-' + Math.floor(1000 + Math.random() * 9000),
      studentId: studentId || 'STU-101',
      donorName: donorName || 'Student Leader',
      itemType,
      quantity: Number(quantity),
      targetDrive,
      dropOffLocation: dropOffLocation || 'School Main Office',
      status: 'Pledged'
    };

    if (isMongoConnected()) {
      const doc = new Donation(newDonation);
      await doc.save();

      const student = await User.findById(studentId);
      if (student) {
        student.itemsDonated += Number(quantity);
        student.ecoPoints += Number(quantity) * 10;
        student.activityLog.unshift({ action: `Pledged ${quantity} ${itemType} items`, points: Number(quantity) * 10, date: new Date() });
        await student.save();
      }

      return res.status(201).json(doc);
    }

    newDonation._id = 'DON-' + Date.now().toString().slice(-4);
    memoryStore.donations.unshift(newDonation);
    const s = memoryUsers.find(u => u.role === 'Student') || memoryUsers[1];
    if (s) {
      s.itemsDonated = (s.itemsDonated || 0) + Number(quantity);
      s.ecoPoints = (s.ecoPoints || 0) + Number(quantity) * 10;
      s.activityLog.unshift({ action: `Pledged ${quantity} ${itemType} items`, points: Number(quantity) * 10, date: new Date().toISOString() });
    }

    res.status(201).json(newDonation);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/certificates', async (req, res) => {
  try {
    if (isMongoConnected()) {
      const certs = await Certificate.find().sort({ createdAt: -1 });
      return res.json(certs);
    }
    res.json(memoryStore.certificates);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/certificates', async (req, res) => {
  try {
    const { studentName, studentId, eventTitle, role, pointsEarned } = req.body;
    const cert = {
      certificateId: 'CERT-' + new Date().getFullYear() + '-' + Math.floor(100 + Math.random() * 900),
      studentName,
      studentId: studentId || 'STU-101',
      eventTitle,
      role: role || 'Eco-Warrior Participant',
      pointsEarned: Number(pointsEarned) || 50,
      issueDate: new Date().toISOString().split('T')[0],
      verificationHash: '0x' + Math.random().toString(16).substr(2, 8)
    };

    if (isMongoConnected()) {
      const doc = new Certificate(cert);
      await doc.save();
      return res.status(201).json(doc);
    }

    memoryStore.certificates.unshift(cert);
    res.status(201).json(cert);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
