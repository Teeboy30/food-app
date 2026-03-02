/* ==============================
   AUTH ROUTES
   ============================== */
const express = require('express');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const db = require('../db');
const { authMiddleware, JWT_SECRET } = require('../middleware/auth');

const router = express.Router();

// Generate a 6-digit OTP
function generateOTP() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

// POST /api/auth/register — Register new user + send OTP
router.post('/register', (req, res) => {
  const { name, phone } = req.body;

  if (!name || !phone) {
    return res.status(400).json({ error: 'Name and phone are required' });
  }

  // Check if user already exists
  const existing = db.findOne('users', (u) => u.phone === phone);
  if (existing) {
    return res.status(400).json({ error: 'Phone number already registered. Please log in.' });
  }

  const otp = generateOTP();
  const otpExpiry = Date.now() + 5 * 60 * 1000; // 5 minutes

  const user = {
    id: uuidv4(),
    name,
    phone,
    otp,
    otpExpiry,
    favorites: [],
    createdAt: new Date().toISOString(),
  };

  db.insertOne('users', user);

  // Simulated OTP — log to console
  console.log('');
  console.log('═══════════════════════════════════════');
  console.log(`  📱 OTP for ${phone}: ${otp}`);
  console.log('═══════════════════════════════════════');
  console.log('');

  res.json({ message: 'OTP sent to your phone number', phone });
});

// POST /api/auth/send-otp — Send OTP to existing user
router.post('/send-otp', (req, res) => {
  const { phone } = req.body;

  if (!phone) {
    return res.status(400).json({ error: 'Phone number is required' });
  }

  const user = db.findOne('users', (u) => u.phone === phone);
  if (!user) {
    return res.status(404).json({ error: 'No account found with this phone number. Please register.' });
  }

  const otp = generateOTP();
  const otpExpiry = Date.now() + 5 * 60 * 1000;

  db.updateOne('users', (u) => u.phone === phone, { otp, otpExpiry });

  // Simulated OTP — log to console
  console.log('');
  console.log('═══════════════════════════════════════');
  console.log(`  📱 OTP for ${phone}: ${otp}`);
  console.log('═══════════════════════════════════════');
  console.log('');

  res.json({ message: 'OTP sent to your phone number', phone });
});

// POST /api/auth/verify-otp — Verify OTP and return JWT
router.post('/verify-otp', (req, res) => {
  const { phone, otp } = req.body;

  if (!phone || !otp) {
    return res.status(400).json({ error: 'Phone and OTP are required' });
  }

  const user = db.findOne('users', (u) => u.phone === phone);
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }

  if (user.otp !== otp) {
    return res.status(400).json({ error: 'Invalid OTP code' });
  }

  if (Date.now() > user.otpExpiry) {
    return res.status(400).json({ error: 'OTP has expired. Please request a new one.' });
  }

  // Clear OTP after successful verification
  db.updateOne('users', (u) => u.phone === phone, { otp: null, otpExpiry: null });

  // Generate JWT
  const token = jwt.sign(
    { id: user.id, name: user.name, phone: user.phone },
    JWT_SECRET,
    { expiresIn: '7d' }
  );

  res.json({
    message: 'Login successful',
    token,
    user: { id: user.id, name: user.name, phone: user.phone },
  });
});

// POST /api/auth/social-login — Simulated social login
router.post('/social-login', (req, res) => {
  const { name, provider } = req.body;

  if (!name || !provider) {
    return res.status(400).json({ error: 'Name and provider are required' });
  }

  // Find or create user by name (simulated for prototype)
  let user = db.findOne('users', (u) => u.name === name);
  
  if (!user) {
    user = {
      id: uuidv4(),
      name,
      phone: `${provider.toLowerCase()}_user`,
      favorites: [],
      createdAt: new Date().toISOString(),
    };
    db.insertOne('users', user);
  }

  // Generate JWT
  const token = jwt.sign(
    { id: user.id, name: user.name, phone: user.phone },
    JWT_SECRET,
    { expiresIn: '7d' }
  );

  res.json({
    message: `Logged in with ${provider}`,
    token,
    user: { id: user.id, name: user.name, phone: user.phone },
  });
});

// GET /api/auth/me — Get current user profile
router.get('/me', authMiddleware, (req, res) => {
  const user = db.findOne('users', (u) => u.id === req.user.id);
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }

  res.json({
    id: user.id,
    name: user.name,
    phone: user.phone,
    favorites: user.favorites || [],
    createdAt: user.createdAt,
  });
});

module.exports = router;
