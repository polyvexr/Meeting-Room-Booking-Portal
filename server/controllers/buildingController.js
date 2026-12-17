const Building = require('../models/Building');

async function getBuildings(req, res) {
  try {
    const includeInactive =
      req.user.role === 'ADMIN' && req.query.includeInactive === 'true';
    const filter = includeInactive ? {} : { isActive: true };
    const buildings = await Building.find(filter).sort({ name: 1 });
    return res.status(200).json({ buildings });
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Failed to load buildings' });
  }
}

async function createBuilding(req, res) {
  try {
    const { name, address } = req.body;
    if (!name || !address) {
      return res.status(400).json({ message: 'Building name and address are required' });
    }

    const existing = await Building.findOne({ name: String(name).trim() });
    if (existing) {
      return res.status(409).json({ message: 'A building with this name already exists' });
    }

    const building = await Building.create({
      name: String(name).trim(),
      address: String(address).trim(),
      isActive: true,
    });

    return res.status(201).json({ building });
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Failed to create building' });
  }
}

async function updateBuilding(req, res) {
  try {
    const { name, address, isActive } = req.body;
    const building = await Building.findById(req.params.id);
    if (!building) {
      return res.status(404).json({ message: 'Building not found' });
    }

    if (name !== undefined) {
      if (!String(name).trim()) {
        return res.status(400).json({ message: 'Building name cannot be empty' });
      }
      const duplicate = await Building.findOne({
        name: String(name).trim(),
        _id: { $ne: building._id },
      });
      if (duplicate) {
        return res.status(409).json({ message: 'Another building already uses this name' });
      }
      building.name = String(name).trim();
    }

    if (address !== undefined) {
      if (!String(address).trim()) {
        return res.status(400).json({ message: 'Building address cannot be empty' });
      }
      building.address = String(address).trim();
    }

    if (typeof isActive === 'boolean') {
      building.isActive = isActive;
    }

    await building.save();
    return res.status(200).json({ building });
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Failed to update building' });
  }
}

async function deactivateBuilding(req, res) {
  try {
    const building = await Building.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      { new: true }
    );
    if (!building) {
      return res.status(404).json({ message: 'Building not found' });
    }
    return res.status(200).json({ building });
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Failed to deactivate building' });
  }
}

module.exports = {
  getBuildings,
  createBuilding,
  updateBuilding,
  deactivateBuilding,
};
