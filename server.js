const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
require('dotenv').config();

const { testConnection } = require('./config/database');
const BiometricPunch = require('./models/BiometricPunch');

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

    // Create punch record
    const punch = await BiometricPunch.create({
      employeeId: punchData.employeeId,
      deviceId: punchData.deviceId,
      punchTime: new Date(punchData.punchTime),
      punchType: punchData.punchType || 'IN',
      biometricType: punchData.biometricType || 'FINGERPRINT',
      verificationMode: punchData.verificationMode,
      workCode: punchData.workCode,
      rawData: punchData.rawData || punchData,
      ipAddress: req.ip || req.connection.remoteAddress
    });

    console.log(`✅ Punch recorded: Employee ${punchData.employeeId} at ${punchData.punchTime}`);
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
    await BiometricPunch.sync({ force: process.env.NODE_ENV === 'development' });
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
