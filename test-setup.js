#!/usr/bin/env node

/**
 * Simple test script to verify ESSL Biometric Backend setup
 * Run with: node test-setup.js
 */

const axios = require('axios');

const BASE_URL = 'http://localhost:3000';

async function testHealthCheck() {
  try {
    console.log('🔍 Testing health check...');
    const response = await axios.get(`${BASE_URL}/health`);
    console.log('✅ Health check passed:', response.data);
    return true;
  } catch (error) {
    console.log('❌ Health check failed:', error.message);
    return false;
  }
}

async function testPunchEndpoint() {
  try {
    console.log('🔍 Testing punch endpoint...');
    const punchData = {
      employeeId: 'TEST001',
      deviceId: 'DEVICE_001',
      punchTime: new Date().toISOString(),
      punchType: 'IN',
      biometricType: 'FINGERPRINT',
      verificationMode: 1,
      workCode: 'TEST'
    };

    const response = await axios.post(`${BASE_URL}/api/punch`, punchData);
    console.log('✅ Punch endpoint test passed:', response.data);
    return true;
  } catch (error) {
    console.log('❌ Punch endpoint test failed:', error.response?.data || error.message);
    return false;
  }
}

async function testPunchHistory() {
  try {
    console.log('🔍 Testing punch history endpoint...');
    const response = await axios.get(`${BASE_URL}/api/punches?employeeId=TEST001&limit=5`);
    console.log('✅ Punch history test passed:', response.data);
    return true;
  } catch (error) {
    console.log('❌ Punch history test failed:', error.response?.data || error.message);
    return false;
  }
}

async function runTests() {
  console.log('🚀 Starting ESSL Biometric Backend Tests\n');
  
  const healthCheck = await testHealthCheck();
  console.log('');
  
  if (!healthCheck) {
    console.log('❌ Server is not running. Please start the server first:');
    console.log('   npm start');
    process.exit(1);
  }
  
  const punchTest = await testPunchEndpoint();
  console.log('');
  
  const historyTest = await testPunchHistory();
  console.log('');
  
  const allPassed = healthCheck && punchTest && historyTest;
  
  if (allPassed) {
    console.log('🎉 All tests passed! ESSL Biometric Backend is working correctly.');
  } else {
    console.log('⚠️  Some tests failed. Check the server logs for details.');
  }
}

// Run tests
runTests().catch(console.error);
