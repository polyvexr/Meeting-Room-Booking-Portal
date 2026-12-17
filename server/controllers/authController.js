const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

function signToken(user) {
  return jwt.sign(
    { id: user._id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );
}

function formatUser(user) {
  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    employeeId: user.employeeId,
    department: user.department,
    role: user.role,
    building: user.building || null,
  };
}

async function register(req, res) {
  try {
    const { name, email, employeeId, department, password } = req.body;

    if (!name || !email || !employeeId || !department || !password) {
      return res.status(400).json({
        message: 'Name, email, employee ID, department, and password are required',
      });
    }

    if (String(password).length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({ message: 'An account with this email already exists' });
    }

    const hashedPassword = await bcrypt.hash(String(password), 10);

    // Public registration is strictly restricted to EMPLOYEE accounts.
    const user = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      employeeId: String(employeeId).trim(),
      department: String(department).trim(),
      password: hashedPassword,
      role: 'EMPLOYEE',
      building: null,
    });

    const token = signToken(user);
    return res.status(201).json({
      token,
      user: formatUser(user),
    });
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Registration failed' });
  }
}

async function login(req, res) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail })
      .select('+password')
      .populate('building', 'name address isActive');

    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const isMatch = await bcrypt.compare(String(password), user.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const token = signToken(user);
    return res.status(200).json({
      token,
      user: formatUser(user),
    });
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Login failed' });
  }
}

async function getMe(req, res) {
  return res.status(200).json({ user: formatUser(req.user) });
}

module.exports = { register, login, getMe };
