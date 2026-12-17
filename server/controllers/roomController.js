const Room = require('../models/Room');
const Building = require('../models/Building');
const Floor = require('../models/Floor');

function isValidTimeFormat(value) {
  if (!/^\d{2}:\d{2}$/.test(value)) return false;
  const [hours, minutes] = value.split(':').map(Number);
  return hours >= 0 && hours <= 23 && minutes >= 0 && minutes <= 59;
}

function toMinutes(timeStr) {
  const [hours, minutes] = timeStr.split(':').map(Number);
  return hours * 60 + minutes;
}

async function getRooms(req, res) {
  try {
    const includeInactive =
      req.user.role === 'ADMIN' && req.query.includeInactive === 'true';

    const filter = includeInactive ? {} : { isActive: true };

    if (req.query.building) {
      filter.building = req.query.building;
    }
    if (req.query.floor) {
      filter.floor = req.query.floor;
    }
    if (req.query.capacity) {
      const minCapacity = Number(req.query.capacity);
      if (!Number.isNaN(minCapacity) && minCapacity > 0) {
        filter.capacity = { $gte: minCapacity };
      }
    }
    if (req.query.projector === 'true') {
      filter['facilities.projector'] = true;
    }
    if (req.query.videoCall === 'true') {
      filter['facilities.videoCall'] = true;
    }
    if (req.query.whiteboard === 'true') {
      filter['facilities.whiteboard'] = true;
    }

    const rooms = await Room.find(filter)
      .populate('building', 'name address isActive')
      .populate('floor', 'floorNumber isActive')
      .sort({ name: 1 });

    // Rule 9: Deactivated buildings/floors/rooms must not appear in room searches.
    const visibleRooms = includeInactive
      ? rooms
      : rooms.filter(
          (room) =>
            room.isActive &&
            room.building &&
            room.building.isActive &&
            room.floor &&
            room.floor.isActive
        );

    return res.status(200).json({ rooms: visibleRooms });
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Failed to load rooms' });
  }
}

async function getRoomById(req, res) {
  try {
    const room = await Room.findById(req.params.id)
      .populate('building', 'name address isActive')
      .populate('floor', 'floorNumber isActive');

    if (!room) {
      return res.status(404).json({ message: 'Room not found' });
    }

    const isFullyActive =
      room.isActive &&
      room.building &&
      room.building.isActive &&
      room.floor &&
      room.floor.isActive;

    if (!isFullyActive && req.user.role !== 'ADMIN') {
      return res.status(404).json({ message: 'Room is unavailable or deactivated' });
    }

    return res.status(200).json({ room });
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Failed to load room details' });
  }
}

async function createRoom(req, res) {
  try {
    const {
      name,
      building,
      floor,
      capacity,
      facilities,
      openingTime = '09:00',
      closingTime = '18:00',
      slotDuration = 30,
    } = req.body;

    if (!name || !building || !floor || !capacity) {
      return res.status(400).json({
        message: 'Room name, building, floor, and capacity are required',
      });
    }

    const parsedCapacity = Number(capacity);
    if (!Number.isInteger(parsedCapacity) || parsedCapacity < 1) {
      return res.status(400).json({ message: 'Capacity must be a positive integer' });
    }

    const parsedDuration = Number(slotDuration);
    if (!Number.isInteger(parsedDuration) || parsedDuration < 15 || parsedDuration > 120) {
      return res.status(400).json({
        message: 'Slot duration must be an integer between 15 and 120 minutes',
      });
    }

    if (!isValidTimeFormat(openingTime) || !isValidTimeFormat(closingTime)) {
      return res.status(400).json({ message: 'Opening and closing times must use HH:MM format' });
    }

    if (toMinutes(openingTime) >= toMinutes(closingTime)) {
      return res.status(400).json({ message: 'Closing time must be after opening time' });
    }

    const buildingDoc = await Building.findById(building);
    if (!buildingDoc) {
      return res.status(404).json({ message: 'Building not found' });
    }

    const floorDoc = await Floor.findById(floor);
    if (!floorDoc || String(floorDoc.building) !== String(buildingDoc._id)) {
      return res.status(400).json({
        message: 'Selected floor does not belong to the selected building',
      });
    }

    const duplicate = await Room.findOne({
      building,
      floor,
      name: String(name).trim(),
    });
    if (duplicate) {
      return res.status(409).json({
        message: 'A room with this name already exists on the selected floor',
      });
    }

    const room = await Room.create({
      name: String(name).trim(),
      building,
      floor,
      capacity: parsedCapacity,
      facilities: {
        projector: Boolean(facilities?.projector),
        videoCall: Boolean(facilities?.videoCall),
        whiteboard: Boolean(facilities?.whiteboard),
      },
      openingTime,
      closingTime,
      slotDuration: parsedDuration,
      isActive: true,
    });

    const populated = await Room.findById(room._id)
      .populate('building', 'name address isActive')
      .populate('floor', 'floorNumber isActive');

    return res.status(201).json({ room: populated });
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Failed to create room' });
  }
}

async function updateRoom(req, res) {
  try {
    const room = await Room.findById(req.params.id);
    if (!room) {
      return res.status(404).json({ message: 'Room not found' });
    }

    const {
      name,
      building,
      floor,
      capacity,
      facilities,
      openingTime,
      closingTime,
      slotDuration,
      isActive,
    } = req.body;

    const targetBuilding = building || room.building;
    const targetFloor = floor || room.floor;

    if (building !== undefined || floor !== undefined) {
      const buildingDoc = await Building.findById(targetBuilding);
      if (!buildingDoc) {
        return res.status(404).json({ message: 'Building not found' });
      }
      const floorDoc = await Floor.findById(targetFloor);
      if (!floorDoc || String(floorDoc.building) !== String(buildingDoc._id)) {
        return res.status(400).json({
          message: 'Selected floor does not belong to the selected building',
        });
      }
      room.building = targetBuilding;
      room.floor = targetFloor;
    }

    if (name !== undefined) {
      if (!String(name).trim()) {
        return res.status(400).json({ message: 'Room name cannot be empty' });
      }
      room.name = String(name).trim();
    }

    if (capacity !== undefined) {
      const parsedCapacity = Number(capacity);
      if (!Number.isInteger(parsedCapacity) || parsedCapacity < 1) {
        return res.status(400).json({ message: 'Capacity must be a positive integer' });
      }
      room.capacity = parsedCapacity;
    }

    if (facilities !== undefined) {
      room.facilities = {
        projector: Boolean(facilities.projector),
        videoCall: Boolean(facilities.videoCall),
        whiteboard: Boolean(facilities.whiteboard),
      };
    }

    const nextOpening = openingTime !== undefined ? openingTime : room.openingTime;
    const nextClosing = closingTime !== undefined ? closingTime : room.closingTime;
    if (!isValidTimeFormat(nextOpening) || !isValidTimeFormat(nextClosing)) {
      return res.status(400).json({ message: 'Opening and closing times must use HH:MM format' });
    }
    if (toMinutes(nextOpening) >= toMinutes(nextClosing)) {
      return res.status(400).json({ message: 'Closing time must be after opening time' });
    }
    room.openingTime = nextOpening;
    room.closingTime = nextClosing;

    if (slotDuration !== undefined) {
      const parsedDuration = Number(slotDuration);
      if (!Number.isInteger(parsedDuration) || parsedDuration < 15 || parsedDuration > 120) {
        return res.status(400).json({
          message: 'Slot duration must be an integer between 15 and 120 minutes',
        });
      }
      room.slotDuration = parsedDuration;
    }

    if (typeof isActive === 'boolean') {
      room.isActive = isActive;
    }

    await room.save();

    const populated = await Room.findById(room._id)
      .populate('building', 'name address isActive')
      .populate('floor', 'floorNumber isActive');

    return res.status(200).json({ room: populated });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: 'A room with this name already exists on the selected floor',
      });
    }
    return res.status(500).json({ message: error.message || 'Failed to update room' });
  }
}

async function deactivateRoom(req, res) {
  try {
    const room = await Room.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      { new: true }
    )
      .populate('building', 'name address isActive')
      .populate('floor', 'floorNumber isActive');

    if (!room) {
      return res.status(404).json({ message: 'Room not found' });
    }
    return res.status(200).json({ room });
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Failed to deactivate room' });
  }
}

module.exports = {
  getRooms,
  getRoomById,
  createRoom,
  updateRoom,
  deactivateRoom,
};
