const Floor = require('../models/Floor');
const Building = require('../models/Building');

async function getFloors(req, res) {
  try {
    const includeInactive =
      req.user.role === 'ADMIN' && req.query.includeInactive === 'true';

    const filter = includeInactive ? {} : { isActive: true };
    if (req.query.building) {
      filter.building = req.query.building;
    }

    const floors = await Floor.find(filter)
      .populate('building', 'name isActive')
      .sort({ floorNumber: 1 });

    const visibleFloors = includeInactive
      ? floors
      : floors.filter((floor) => floor.building && floor.building.isActive);

    return res.status(200).json({ floors: visibleFloors });
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Failed to load floors' });
  }
}

async function createFloor(req, res) {
  try {
    const { building, floorNumber } = req.body;
    if (!building || floorNumber === undefined || floorNumber === '') {
      return res.status(400).json({ message: 'Building and floor number are required' });
    }

    const parsedNumber = Number(floorNumber);
    if (!Number.isInteger(parsedNumber)) {
      return res.status(400).json({ message: 'Floor number must be an integer' });
    }

    const buildingDoc = await Building.findById(building);
    if (!buildingDoc) {
      return res.status(404).json({ message: 'Building not found' });
    }

    const existing = await Floor.findOne({ building, floorNumber: parsedNumber });
    if (existing) {
      return res.status(409).json({ message: 'This floor already exists in the selected building' });
    }

    const floor = await Floor.create({
      building,
      floorNumber: parsedNumber,
      isActive: true,
    });

    const populated = await Floor.findById(floor._id).populate('building', 'name isActive');
    return res.status(201).json({ floor: populated });
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Failed to create floor' });
  }
}

async function updateFloor(req, res) {
  try {
    const { floorNumber, isActive, building } = req.body;
    const floor = await Floor.findById(req.params.id);
    if (!floor) {
      return res.status(404).json({ message: 'Floor not found' });
    }

    if (building !== undefined) {
      const buildingDoc = await Building.findById(building);
      if (!buildingDoc) {
        return res.status(404).json({ message: 'Building not found' });
      }
      floor.building = building;
    }

    if (floorNumber !== undefined) {
      const parsedNumber = Number(floorNumber);
      if (!Number.isInteger(parsedNumber)) {
        return res.status(400).json({ message: 'Floor number must be an integer' });
      }
      const duplicate = await Floor.findOne({
        building: floor.building,
        floorNumber: parsedNumber,
        _id: { $ne: floor._id },
      });
      if (duplicate) {
        return res.status(409).json({ message: 'This floor number already exists in the building' });
      }
      floor.floorNumber = parsedNumber;
    }

    if (typeof isActive === 'boolean') {
      floor.isActive = isActive;
    }

    await floor.save();
    const populated = await Floor.findById(floor._id).populate('building', 'name isActive');
    return res.status(200).json({ floor: populated });
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Failed to update floor' });
  }
}

module.exports = { getFloors, createFloor, updateFloor };
