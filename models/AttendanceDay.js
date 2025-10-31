const { DataTypes, Op } = require('sequelize');
const { sequelize } = require('../config/database');
const BiometricPunch = require('./BiometricPunch');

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

// Helper: Rebuild and save an AttendanceDay row from all punches of a date
// dateISO should be in 'YYYY-MM-DD' (UTC) format suitable for DATEONLY
AttendanceDay.rebuildForDate = async function rebuildForDate(employeeId, dateISO) {
  if (!employeeId || !dateISO) throw new Error('employeeId and dateISO are required');

  // Compute start/end bounds in UTC for the given date
  const start = new Date(`${dateISO}T00:00:00.000Z`);
  const end = new Date(start.getTime());
  end.setUTCDate(end.getUTCDate() + 1);

  const punches = await BiometricPunch.findAll({
    where: {
      employeeId,
      punchTime: { [Op.gte]: start, [Op.lt]: end }
    },
    order: [['punchTime', 'ASC']]
  });

  if (!punches || punches.length === 0) {
    // If no punches for the day, remove any existing rollup
    await AttendanceDay.destroy({ where: { employeeId, attendance_date: dateISO } });
    return null;
  }

  let firstInAt = null;
  let lastOutAt = null;
  let lastPunchType = null;
  let openInAt = null; // last unmatched IN
  let totalWorkedSeconds = 0;

  for (const p of punches) {
    const type = (p.punchType || '').toUpperCase();
    const ts = new Date(p.punchTime);

    if (type === 'IN') {
      if (!firstInAt) firstInAt = ts;
      // Start a new open interval only if not already open
      if (!openInAt) openInAt = ts;
      lastPunchType = 'IN';
    } else if (type === 'OUT') {
      // Close interval if open
      if (openInAt) {
        const diffSec = Math.max(0, Math.floor((ts.getTime() - openInAt.getTime()) / 1000));
        totalWorkedSeconds += diffSec;
        openInAt = null;
      }
      lastOutAt = ts;
      lastPunchType = 'OUT';
    } else {
      // Unknown type - ignore for totals but still track last type
      lastPunchType = type || lastPunchType;
    }
  }

  // If the day ends with an IN and no OUT, keep interval open (do not add to total)

  const [row, created] = await AttendanceDay.findOrCreate({
    where: { employeeId, attendance_date: dateISO },
    defaults: {
      first_in_at: firstInAt,
      last_out_at: lastOutAt,
      last_punch_type: lastPunchType || null,
      total_worked_seconds: totalWorkedSeconds,
      total_break_seconds: 0,
      status: 'PRESENT'
    }
  });

  if (!created) {
    row.firstInAt = firstInAt;
    row.lastOutAt = lastOutAt;
    row.lastPunchType = lastPunchType || null;
    row.totalWorkedSeconds = totalWorkedSeconds;
    // keep break seconds as-is for now; update when breaks are modeled
    await row.save();
  }

  return row;
};

// Convenience: Update rollup for the day of a given punch timestamp
AttendanceDay.rebuildForPunch = async function rebuildForPunch(employeeId, punchTime) {
  const dt = new Date(punchTime);
  const dateISO = new Date(Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth(), dt.getUTCDate()))
    .toISOString()
    .slice(0, 10);
  return AttendanceDay.rebuildForDate(employeeId, dateISO);
};
