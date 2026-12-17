const fs = require('fs');
const path = require('path');
const bcrypt = require('bcrypt');
const mongoose = require('mongoose');

const envPath = path.join(__dirname, '..', '.env');
if (fs.existsSync(envPath)) {
  process.loadEnvFile(envPath);
}

const connectDB = require('../config/db');
const User = require('../models/User');
const Building = require('../models/Building');
const Floor = require('../models/Floor');
const Room = require('../models/Room');

async function findOrCreateBuilding(data) {
  let building = await Building.findOne({ name: data.name });
  if (!building) {
    building = await Building.create(data);
  }
  return building;
}

async function findOrCreateFloor(buildingId, floorNumber) {
  let floor = await Floor.findOne({ building: buildingId, floorNumber });
  if (!floor) {
    floor = await Floor.create({ building: buildingId, floorNumber, isActive: true });
  }
  return floor;
}

async function findOrCreateRoom(data) {
  let room = await Room.findOne({
    building: data.building,
    floor: data.floor,
    name: data.name,
  });
  if (!room) {
    room = await Room.create(data);
  }
  return room;
}

async function findOrCreateUser(data) {
  let user = await User.findOne({ email: data.email });
  if (!user) {
    const hashedPassword = await bcrypt.hash(data.password, 10);
    user = await User.create({
      ...data,
      password: hashedPassword,
    });
  }
  return user;
}

async function seed() {
  if (!process.env.MONGO_URI) {
    console.error('MONGO_URI is required in server/.env before running the seed script.');
    process.exit(1);
  }

  const connected = await connectDB();
  if (!connected) {
    console.error('Could not connect to MongoDB.');
    process.exit(1);
  }

  try {
    // 1. Seed 2 Buildings
    const northTower = await findOrCreateBuilding({
      name: 'North Tower',
      address: '100 Innovation Way, Suite 100',
      isActive: true,
    });

    const southCampus = await findOrCreateBuilding({
      name: 'South Campus',
      address: '250 Enterprise Blvd, Block B',
      isActive: true,
    });

    // 2. Seed Floors for both buildings
    const ntFloor1 = await findOrCreateFloor(northTower._id, 1);
    const ntFloor2 = await findOrCreateFloor(northTower._id, 2);
    const scFloor1 = await findOrCreateFloor(southCampus._id, 1);
    const scFloor2 = await findOrCreateFloor(southCampus._id, 2);

    // 3. Seed 8 Meeting Rooms across the 2 buildings
    const roomsData = [
      {
        name: 'Boardroom Alpha',
        building: northTower._id,
        floor: ntFloor1._id,
        capacity: 14,
        facilities: { projector: true, videoCall: true, whiteboard: true },
        openingTime: '08:00',
        closingTime: '19:00',
        slotDuration: 30,
      },
      {
        name: 'Huddle Pod 1A',
        building: northTower._id,
        floor: ntFloor1._id,
        capacity: 4,
        facilities: { projector: false, videoCall: true, whiteboard: true },
        openingTime: '09:00',
        closingTime: '18:00',
        slotDuration: 30,
      },
      {
        name: 'Cedar Conference',
        building: northTower._id,
        floor: ntFloor2._id,
        capacity: 10,
        facilities: { projector: true, videoCall: true, whiteboard: false },
        openingTime: '09:00',
        closingTime: '18:00',
        slotDuration: 30,
      },
      {
        name: 'Focus Studio 2B',
        building: northTower._id,
        floor: ntFloor2._id,
        capacity: 6,
        facilities: { projector: false, videoCall: false, whiteboard: true },
        openingTime: '09:00',
        closingTime: '18:00',
        slotDuration: 30,
      },
      {
        name: 'Summit Hall',
        building: southCampus._id,
        floor: scFloor1._id,
        capacity: 20,
        facilities: { projector: true, videoCall: true, whiteboard: true },
        openingTime: '08:30',
        closingTime: '18:30',
        slotDuration: 30,
      },
      {
        name: 'Maple Room',
        building: southCampus._id,
        floor: scFloor1._id,
        capacity: 8,
        facilities: { projector: true, videoCall: false, whiteboard: true },
        openingTime: '09:00',
        closingTime: '18:00',
        slotDuration: 30,
      },
      {
        name: 'Bridge Sync Room',
        building: southCampus._id,
        floor: scFloor2._id,
        capacity: 12,
        facilities: { projector: false, videoCall: true, whiteboard: true },
        openingTime: '09:00',
        closingTime: '18:00',
        slotDuration: 30,
      },
      {
        name: 'Quiet Alcove 2C',
        building: southCampus._id,
        floor: scFloor2._id,
        capacity: 4,
        facilities: { projector: false, videoCall: true, whiteboard: false },
        openingTime: '09:00',
        closingTime: '17:30',
        slotDuration: 30,
      },
    ];

    for (const roomData of roomsData) {
      await findOrCreateRoom({ ...roomData, isActive: true });
    }

    // 4. Seed 1 Admin Account
    await findOrCreateUser({
      name: 'System Admin',
      email: 'admin@company.com',
      employeeId: 'ADM-001',
      department: 'IT Administration',
      password: 'Password123!',
      role: 'ADMIN',
      building: null,
    });

    // 5. Seed 2 Facilities Manager Accounts
    await findOrCreateUser({
      name: 'North Tower FM',
      email: 'fm.north@company.com',
      employeeId: 'FM-101',
      department: 'Facilities',
      password: 'Password123!',
      role: 'FACILITIES_MANAGER',
      building: northTower._id,
    });

    await findOrCreateUser({
      name: 'South Campus FM',
      email: 'fm.south@company.com',
      employeeId: 'FM-102',
      department: 'Facilities',
      password: 'Password123!',
      role: 'FACILITIES_MANAGER',
      building: southCampus._id,
    });

    console.log('Seed completed successfully:');
    console.log('- 1 Admin account');
    console.log('- 2 Buildings (with 2 floors each)');
    console.log('- 8 Meeting Rooms');
    console.log('- 2 Facilities Manager accounts');
  } catch (error) {
    console.error('Seed failed:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
}

seed();
