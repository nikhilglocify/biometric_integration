const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
require('dotenv').config();

const { testConnection } = require('./config/database');
const { Op } = require('sequelize');
const BiometricPunch = require('./models/BiometricPunch');
const Employee = require('./models/Employee');
const AttendanceDay = require('./models/AttendanceDay');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json({ limit: '10mb' }));
app.use(bodyParser.urlencoded({ extended: true, limit: '10mb' }));

// Request logging middleware
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

// Employees endpoints
app.get('/api/employees', async (req, res) => {
  try {
    const employees = await Employee.findAll({ order: [['created_at', 'DESC']] });
    res.json(employees.map(e => ({
      employeeId: e.employeeId,
      name: e.name,
      dob: e.dob,
      department: e.department,
      role: e.role
    })));
  } catch (error) {
    console.error('❌ Error fetching employees:', error.message);
    res.status(500).json({ success: false, error: 'Failed to fetch employees' });
  }
});

app.get('/api/employees/:employeeId', async (req, res) => {
  try {
    const employee = await Employee.findOne({ where: { employeeId: req.params.employeeId } });
    if (!employee) return res.status(404).json({ success: false, error: 'Employee not found' });
    res.json({
      employeeId: employee.employeeId,
      name: employee.name,
      dob: employee.dob,
      department: employee.department,
      role: employee.role
    });
  } catch (error) {
    console.error('❌ Error fetching employee:', error.message);
    res.status(500).json({ success: false, error: 'Failed to fetch employee' });
  }
});

app.post('/api/employees', async (req, res) => {
  try {
    const { employeeId, name, dob, department, role } = req.body || {};
    if (!employeeId || !name) {
      return res.status(400).json({ success: false, error: 'employeeId and name are required' });
    }
    const [employee, created] = await Employee.findOrCreate({
      where: { employeeId },
      defaults: { name, dob: dob || null, department: department || null, role: role || null }
    });
    if (!created) {
      // Update existing
      employee.name = name;
      employee.dob = dob || null;
      employee.department = department || null;
      employee.role = role || null;
      await employee.save();
    }
    res.status(created ? 201 : 200).json({
      employeeId: employee.employeeId,
      name: employee.name,
      dob: employee.dob,
      department: employee.department,
      role: employee.role
    });
  } catch (error) {
    console.error('❌ Error creating/updating employee:', error.message);
    res.status(500).json({ success: false, error: 'Failed to save employee' });
  }
});

// ESSL punch data endpoint
app.post('/api/punch', async (req, res) => {
  try {
    const punchData = req.body;
    
    // Validate required fields
    if (!punchData.employeeId || !punchData.deviceId || !punchData.punchTime) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: employeeId, deviceId, punchTime'
      });
    }

    // Ensure employee exists (soft-check only). If not found, still accept the punch.
    const employee = await Employee.findOne({ where: { employeeId: punchData.employeeId } });
    if (!employee) {
      console.warn(`⚠️  Employee ${punchData.employeeId} not found. Accepting punch as orphan; it will appear when the employee is later created.`);
    }

    // Parse time (prefer ISO) and compute attendance date bounds in UTC
    const punchTime = new Date(punchData.punchTime);
    if (Number.isNaN(punchTime.getTime())) {
      return res.status(400).json({ success: false, error: 'Invalid punchTime' });
    }
    const dayStartUTC = new Date(Date.UTC(punchTime.getUTCFullYear(), punchTime.getUTCMonth(), punchTime.getUTCDate(), 0, 0, 0));
    const dayEndUTC = new Date(dayStartUTC.getTime());
    dayEndUTC.setUTCDate(dayEndUTC.getUTCDate() + 1);

    // Decide punch type: use provided if valid, else alternate within the day
    let computedPunchType = undefined;
    const providedType = (punchData.punchType || '').toUpperCase();
    if (providedType === 'IN' || providedType === 'OUT') {
      computedPunchType = providedType;
    } else {
      const lastPunch = await BiometricPunch.findOne({
        where: {
          employeeId: punchData.employeeId,
          punchTime: { [Op.gte]: dayStartUTC, [Op.lt]: dayEndUTC }
        },
        order: [['punchTime', 'DESC']]
      });
      // Alternate: if last was IN then OUT, else IN
      computedPunchType = lastPunch?.punchType === 'IN' ? 'OUT' : 'IN';
    }

    // Normalize biometric type to a supported enum value
    const allowedBiometricTypes = ['FINGERPRINT', 'FACE', 'CARD', 'PASSWORD'];
    const incomingBio = (punchData.biometricType || '').toUpperCase();
    const normalizedBiometricType = allowedBiometricTypes.includes(incomingBio)
      ? incomingBio
      : 'FINGERPRINT';

    // Create punch record
    const punch = await BiometricPunch.create({
      employeeId: punchData.employeeId,
      deviceId: punchData.deviceId,
      punchTime,
      punchType: computedPunchType,
      biometricType: normalizedBiometricType,
      verificationMode: punchData.verificationMode,
      workCode: punchData.workCode,
      rawData: punchData.rawData || punchData,
      ipAddress: req.ip || req.connection.remoteAddress
    });

    console.log(`✅ Punch recorded: Employee ${punchData.employeeId} at ${punchTime.toISOString()} (${punch.punchType})`);
    // Update daily attendance rollup for this employee and date
    try {
      await AttendanceDay.rebuildForPunch(punch.employeeId, punch.punchTime);
    } catch (rollupErr) {
      console.warn('⚠️  Failed to update AttendanceDay rollup:', rollupErr.message);
    }
    console.log('📊 Created punch data:', {
      id: punch.id,
      employeeId: punch.employeeId,
      punchTime: punch.punchTime,
      punchType: punch.punchType
    });
    res.status(201).json({
      success: true,
      message: 'Punch data recorded successfully',
      data: {
        id: punch.id,
        employeeId: punch.employeeId,
        punchTime: punch.punchTime,
        punchType: punch.punchType
      }
    });

  } catch (error) {
    console.error('❌ Error recording punch:', error.message);
    res.status(500).json({
      success: false,
      error: 'Failed to record punch data',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Get punch history endpoint (optional)
app.get('/api/punches', async (req, res) => {
  try {
    const { employeeId, deviceId, limit = 50, offset = 0 } = req.query;
    
    const whereClause = {};
    if (employeeId) whereClause.employeeId = employeeId;
    if (deviceId) whereClause.deviceId = deviceId;

    const punches = await BiometricPunch.findAndCountAll({
      where: whereClause,
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [['punchTime', 'DESC']]
    });

    res.json({
      success: true,
      data: punches.rows,
      total: punches.count,
      limit: parseInt(limit),
      offset: parseInt(offset)
    });

  } catch (error) {
    console.error('❌ Error fetching punches:', error.message);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch punch data'
    });
  }
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('❌ Unhandled error:', err.message);
  res.status(500).json({
    success: false,
    error: 'Internal server error'
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    error: 'Endpoint not found'
  });
});

// Start server
const startServer = async () => {
  try {
    // Test database connection
    await testConnection();
    
    // Sync database (create tables if they don't exist)
    const useForce = process.env.NODE_ENV === 'development';
    await Employee.sync({ alter: useForce });
    await BiometricPunch.sync({ alter: useForce });
    console.log('✅ Database tables synchronized');

    // Start listening
    app.listen(PORT, () => {
      console.log(`🚀 ESSL Biometric Backend running on port ${PORT}`);
      console.log(`📊 Health check: http://localhost:${PORT}/health`);
      console.log(`📝 Punch endpoint: http://localhost:${PORT}/api/punch`);
    });

  } catch (error) {
    console.error('❌ Failed to start server:', error.message);
    process.exit(1);
  }
};

// Handle graceful shutdown
process.on('SIGTERM', () => {
  console.log('🛑 SIGTERM received, shutting down gracefully');
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('🛑 SIGINT received, shutting down gracefully');
  process.exit(0);
});

startServer();
