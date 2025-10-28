const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const BiometricPunch = sequelize.define('BiometricPunch', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  employeeId: {
    type: DataTypes.STRING(50),
    allowNull: false,
    field: 'employee_id'
  },
  deviceId: {
    type: DataTypes.STRING(50),
    allowNull: false,
    field: 'device_id'
  },
  punchTime: {
    type: DataTypes.DATE,
    allowNull: false,
    field: 'punch_time'
  },
  punchType: {
    type: DataTypes.ENUM('IN', 'OUT', 'BREAK_IN', 'BREAK_OUT'),
    allowNull: false,
    field: 'punch_type'
  },
  biometricType: {
    type: DataTypes.ENUM('FINGERPRINT', 'FACE', 'CARD', 'PASSWORD'),
    allowNull: false,
    field: 'biometric_type'
  },
  verificationMode: {
    type: DataTypes.INTEGER,
    allowNull: true,
    field: 'verification_mode'
  },
  workCode: {
    type: DataTypes.STRING(20),
    allowNull: true,
    field: 'work_code'
  },
  rawData: {
    type: DataTypes.JSONB,
    allowNull: true,
    field: 'raw_data'
  },
  ipAddress: {
    type: DataTypes.STRING(45),
    allowNull: true,
    field: 'ip_address'
  },
  createdAt: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: DataTypes.NOW,
    field: 'created_at'
  },
  updatedAt: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: DataTypes.NOW,
    field: 'updated_at'
  }
}, {
  tableName: 'biometric_punches',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at',
  indexes: [
    {
      fields: ['employee_id', 'punch_time']
    },
    {
      fields: ['device_id', 'punch_time']
    },
    {
      fields: ['punch_time']
    }
  ]
});

module.exports = BiometricPunch;
