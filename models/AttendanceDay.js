const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const AttendanceDay = sequelize.define('AttendanceDay', {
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
  attendanceDate: {
    type: DataTypes.DATEONLY,
    allowNull: false,
    field: 'attendance_date'
  },
  firstInAt: {
    type: DataTypes.DATE,
    allowNull: true,
    field: 'first_in_at'
  },
  lastOutAt: {
    type: DataTypes.DATE,
    allowNull: true,
    field: 'last_out_at'
  },
  lastPunchType: {
    type: DataTypes.ENUM('IN', 'OUT'),
    allowNull: true,
    field: 'last_punch_type'
  },
  totalWorkedSeconds: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0,
    field: 'total_worked_seconds'
  },
  totalBreakSeconds: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0,
    field: 'total_break_seconds'
  },
  status: {
    type: DataTypes.ENUM('PRESENT', 'ABSENT', 'HALF_DAY', 'ON_LEAVE'),
    allowNull: false,
    defaultValue: 'PRESENT',
    field: 'status'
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
  tableName: 'attendance_days',
  indexes: [
    { unique: true, fields: ['employee_id', 'attendance_date'] },
    { fields: ['attendance_date'] }
  ],
  createdAt: 'created_at',
  updatedAt: 'updated_at'
});

module.exports = AttendanceDay;
