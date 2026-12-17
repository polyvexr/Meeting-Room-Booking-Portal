const bcrypt = require('bcrypt');
const User = require('../models/User');
const Building = require('../models/Building');

async function listFacilitiesManagers(req, res) {
  try {
    const managers = await User.find({ role: 'FACILITIES_MANAGER' })
      .populate('building', 'name address isActive')
      .sort({ createdAt: -1 });
    return res.status(200).json({ managers });
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Failed to load facilities managers' });
  }
}

async function createFacilitiesManager(req, res) {
  try {
    const { name, email, employeeId, department, password, building } = req.body;

    if (!name || !email || !password || !building) {
      return res.status(400).json({
        message: 'Name, email, password, and assigned building are required',
      });
    }

    if (String(password).length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    const buildingDoc = await Building.findById(building);
    if (!buildingDoc) {
      return res.status(404).json({ message: 'Assigned building not found' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({ message: 'An account with this email already exists' });
    }

    const hashedPassword = await bcrypt.hash(String(password), 10);

    const manager = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      employeeId: employeeId ? String(employeeId).trim() : '',
      department: department ? String(department).trim() : 'Facilities',
      password: hashedPassword,
      role: 'FACILITIES_MANAGER',
      building: buildingDoc._id,
    });

    const populated = await User.findById(manager._id).populate('building', 'name address isActive');
    return res.status(201).json({ manager: populated });
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Failed to create facilities manager' });
  }
}

module.exports = { listFacilitiesManagers, createFacilitiesManager };
