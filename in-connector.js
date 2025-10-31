#!/usr/bin/env node

/**
 * ESSL Device Connector
 * Connects to ESSL biometric device and fetches attendance logs
 * Device Details from your image: IP 192.168.0.201, Port 4370, Device Number 1
 */

const ZKLib = require('node-zklib');
const axios = require('axios');

// Device configuration from your image
const DEVICE_CONFIG = {
  ip: process.env.DEVICE_IP || '192.168.0.201',
  port: Number(process.env.DEVICE_PORT || 4370),
  deviceId: Number(process.env.DEVICE_ID || 1),
  timeout: 10000,
  inport: 5200
};

// Backend configuration
const BACKEND_CONFIG = {
  url: process.env.BACKEND_URL || 'http://localhost:3000',
  apiKey: process.env.API_KEY || 'dev-key-123'
};

let zk = null;
let isConnected = false;

// Verify mode mapping (common ESSL values)
const VERIFY_MODE_MAP = {
  1: 'FINGERPRINT',
  2: 'FINGERPRINT', 
  3: 'CARD',
  4: 'PASSWORD',
  5: 'FACE',
  15: 'FACE',
  0: 'PASSWORD'
};

function mapVerifyMode(verifyMode) {
  if (verifyMode === undefined || verifyMode === null) return 'UNKNOWN';
  return VERIFY_MODE_MAP[verifyMode] || 'UNKNOWN';
}

function getEmployeeIdFromLog(log) {
  // Support multiple shapes returned by node-zklib across versions/models
  const candidate =
    log.deviceUserId ||
    log.userId ||
    log.uid ||
    log.enrollNumber ||
    log.userSn;
  return candidate !== undefined && candidate !== null ? String(candidate) : undefined;
}

function getDateFromLog(log) {
  // Prefer actual Date if present, else parse ISO/string
  const ts = log.attTime || log.recordTime || log.timestamp || log.time;
  if (!ts) return undefined;
  return ts instanceof Date ? ts : new Date(ts);
}

function formatLogForBackend(log) {
  const employeeId = getEmployeeIdFromLog(log);
  const when = getDateFromLog(log);

  return {
    employeeId,
    deviceId: `x2008_${DEVICE_CONFIG.deviceId}`,
    punchTime: when ? when.toISOString() : undefined,
    punchType: 'IN',
    biometricType: mapVerifyMode(log.verifyType),
    verificationMode: log.verifyType ?? null,
    workCode: log.workCode ?? null,
    rawData: {
      originalLog: log,
      deviceNumber: DEVICE_CONFIG.deviceId,
      deviceIP: DEVICE_CONFIG.ip,
      fetchedAt: new Date().toISOString()
    //   localTime: new Date().toLocaleString()
    }
  };
}

async function testDeviceConnectivity() {
  console.log('🔍 Testing device connectivity...');
  console.log(`📡 Device: ${DEVICE_CONFIG.ip}:${DEVICE_CONFIG.port}`);
  
  try {
    // Test basic connectivity
    const net = require('net');
    const socket = new net.Socket();
    
    await new Promise((resolve, reject) => {
      socket.setTimeout(5000);
      socket.connect(DEVICE_CONFIG.port, DEVICE_CONFIG.ip, () => {
        console.log('✅ TCP connection successful');
        socket.destroy();
        resolve();
      });
      
      socket.on('error', (err) => {
        console.log('❌ TCP connection failed:', err.message);
        reject(err);
      });
      
      socket.on('timeout', () => {
        console.log('❌ TCP connection timeout');
        socket.destroy();
        reject(new Error('Connection timeout'));
      });
    });
    
    return true;
  } catch (error) {
    console.log('❌ Device connectivity test failed:', error.message);
    return false;
  }
}

async function connectToDevice() {
  console.log('🔌 Connecting to ESSL device...');
  
  try {
    zk = new ZKLib(DEVICE_CONFIG.ip, DEVICE_CONFIG.port, DEVICE_CONFIG.timeout, DEVICE_CONFIG.inport);
    await zk.createSocket();
    await zk.enableDevice(); // Enable the device
    
    console.log('✅ Connected to ESSL device successfully!');
    isConnected = true;
    
    // Get device info
    try {
      const deviceInfo = await zk.getInfo();
      console.log('📊 Device Info:', deviceInfo);
    } catch (infoError) {
      console.log('⚠️  Could not fetch device info:', infoError.message);
    }
    
    return true;
  } catch (error) {
    console.log('❌ Failed to connect to device:', error.message);
    isConnected = false;
    return false;
  }
}

async function fetchAttendanceLogs() {
  if (!isConnected) {
    console.log('❌ Not connected to device');
    return;
  }
  
  console.log('📋 Fetching attendance logs...');
  
  try {
    const logs = await zk.getAttendances();
    const data = Array.isArray(logs) ? logs : (logs?.data || []);
    console.log(`📊 Found ${data.length} attendance records`);
    
    if (data.length > 0) {
      console.log('\n📝 Sample logs:');
      data.slice(0, 5).forEach((log, index) => {
        console.log(`\n--- Log ${index + 1} ---`);
        console.log('Raw log:', JSON.stringify(log, null, 2));
        
        const formattedLog = formatLogForBackend(log);
        console.log('Formatted for backend:', JSON.stringify(formattedLog, null, 2));
      });
      
      if (data.length > 5) {
        console.log(`\n... and ${data.length - 5} more logs`);
      }
    } else {
      console.log('📭 No attendance logs found on device');
    }
    
    return data;
  } catch (error) {
    console.log('❌ Failed to fetch logs:', error.message);
    return [];
  }
}

async function setupRealtimeEvents() {
  if (!isConnected) {
    console.log('❌ Not connected to device');
    return;
  }
  
  console.log('👂 Setting up real-time event listeners...');
  
  try {
    // Prefer getRealTimeLogs and auto-retry if it stops
    if (typeof zk.getRealTimeLogs === 'function') {
      const startRealtime = async () => {
        console.log("🔍 Starting getRealTimeLogs...");
        try {
          // Try different approaches
          console.log("📡 Attempting getRealTimeLogs with callback...");
          
          // Method 1: Direct callback
          const result = await zk.getRealTimeLogs(async (log) => {
            console.log('\n🔔 NEW PUNCH DETECTED!',log);
            console.log('Raw real-time log:', JSON.stringify(log, null, 2));
            const formattedLog = formatLogForBackend(log);
            console.log('Formatted for backend:', JSON.stringify(formattedLog, null, 2));
            await maybePostIfEmployeeExists(formattedLog);
          });
          
          console.log('✅ getRealTimeLogs started, result:', result);
          console.log('👂 Waiting for punches... (try punching now!)');
          
        } catch (err) {
          console.log('❌ getRealTimeLogs failed:', err.message);
          console.log('🔄 Retrying in 5s...');
          setTimeout(() => {
            if (isConnected) startRealtime();
          }, 5000);
        }
      };
      await startRealtime();
    } else if (typeof zk.enableRealtime === 'function' && typeof zk.on === 'function') {
      // Fallback to older event API
      zk.on('attendance', (log) => {
        console.log('\n🔔 NEW PUNCH DETECTED!');
        console.log('Raw real-time log:', JSON.stringify(log, null, 2));
        const formattedLog = formatLogForBackend(log);
        console.log('Formatted for backend:', JSON.stringify(formattedLog, null, 2));
        maybePostIfEmployeeExists(formattedLog);
      });
      await zk.enableRealtime();
      console.log('✅ Real-time events enabled (enableRealtime/on)');
    } else {
      console.log('⚠️  Realtime not supported by this library version; will rely on periodic polling.');
    }
  } catch (error) {
    console.log('❌ Failed to setup real-time events:', error.message);
  }
}

async function postToBackend(logData) {
  try {
    console.log('📤 Posting to backend...');
    
    const response = await axios.post(`${BACKEND_CONFIG.url}/api/punch`, logData, {
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${BACKEND_CONFIG.apiKey}`
      },
      timeout: 5000
    });
    
    console.log('✅ Backend response:', response.data);
    return true;
  } catch (error) {
    console.log('❌ Failed to post to backend:', error.response?.data || error.message);
    return false;
  }
}

async function employeeExists(employeeId) {
  if (!employeeId) return false;
  try {
    const res = await axios.get(`${BACKEND_CONFIG.url}/api/employees/${encodeURIComponent(employeeId)}`, {
      timeout: 4000
    });
    // 200 means exists
    return Boolean(res && res.status === 200);
  } catch (error) {
    // 404 or network errors -> treat as not existing
    if (error?.response?.status === 404) return false;
    console.log('⚠️  Employee existence check failed:', error.response?.data || error.message);
    return false;
  }
}

async function maybePostIfEmployeeExists(payload) {
  try {
    if (!payload?.employeeId) {
      console.log('⚠️  Missing employeeId; skipping backend post');
      return false;
    }
    // const exists = await employeeExists(payload.employeeId);
    // if (!exists) {
    //   console.log(`🚫 Employee ${payload.employeeId} not found in backend; not recording punch`);
    //   return false;
    // }
    return await postToBackend(payload);
  } catch (e) {
    console.log('⚠️  Failed to conditionally post:', e.message);
    return false;
  }
}

async function disconnect() {
  if (zk && isConnected) {
    try {
      await zk.disconnect();
      console.log('🔌 Disconnected from device');
    } catch (error) {
      console.log('⚠️  Error during disconnect:', error.message);
    }
  }
}

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('\n🛑 Shutting down...');
  await disconnect();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('\n🛑 Shutting down...');
  await disconnect();
  process.exit(0);
});

// Main execution
async function main() {
  console.log('🚀 ESSL Device Connector Starting...');
  console.log('📋 Configuration:');
  console.log(`   Device: ${DEVICE_CONFIG.ip}:${DEVICE_CONFIG.port}`);
  console.log(`   Device ID: ${DEVICE_CONFIG.deviceId}`);
  console.log(`   Backend: ${BACKEND_CONFIG.url}`);
  console.log('');
  
  // Step 1: Test basic connectivity
  const connectivityOk = await testDeviceConnectivity();
  if (!connectivityOk) {
    console.log('❌ Cannot proceed without device connectivity');
    process.exit(1);
  }
  
  // Step 2: Connect to device
  const connected = await connectToDevice();
  if (!connected) {
    console.log('❌ Cannot proceed without device connection');
    process.exit(1);
  }
  
  // Step 3: Fetch existing logs
//   const logs = await fetchAttendanceLogs();
  
  // Step 4: Setup real-time monitoring
  await setupRealtimeEvents();
  
  console.log('\n✅ Device connector is running!');
  console.log('📝 Monitoring for new punches...');
  console.log('💡 Press Ctrl+C to stop');
  
  // Fallback: Check for new logs every 10 seconds as backup
  let lastLogCount = 0;
//   setInterval(async () => {
//     try {
//       if (isConnected) {
//         const logs = await zk.getAttendances();
//         const data = Array.isArray(logs) ? logs : (logs?.data || []);
//         const currentCount = data.length;
        
//         if (currentCount > lastLogCount) {
//           const newLogs = data.slice(-(currentCount - lastLogCount));
//           console.log(`\n🔄 Found ${newLogs.length} new logs via polling:`);
//           newLogs.forEach((log, index) => {
//             console.log(`\n--- New Log ${index + 1} ---`);
//             console.log('Raw log:', JSON.stringify(log, null, 2));
//             const formattedLog = formatLogForBackend(log);
//             console.log('Formatted for backend:', JSON.stringify(formattedLog, null, 2));
//           });
//           lastLogCount = currentCount;
//         }
//       }
//     } catch (e) {
//       console.log('⚠️  Polling error:', e);
//     }
//   }, 10000); // Check every 10 seconds
  
  // Keep the process alive
  // 1) Reconnect watcher
  // setInterval(() => {
  //   if (!isConnected) {
  //     console.log('⚠️  Connection lost, attempting to reconnect...');
  //     connectToDevice().then(connected => {

  //       if (connected) {
  //         setupRealtimeEvents();
  //       }
  //     });
  //   }
  // }, 30000); // Check every 30 seconds

//   // 2) Periodic polling to fetch logs
//   setInterval(async () => {
//     try {
//       if (isConnected) {
//         await fetchAttendanceLogs();
//       }
//     } catch (e) {
//       console.log('⚠️  Polling error:', e.message);
//     }
//   }, 30000);
}

// Run the main function
main().catch(error => {
  console.error('💥 Fatal error:', error.message);
  process.exit(1);
});
