"use client";

import { useMemo, useState } from 'react';
import { Calendar, Clock } from 'lucide-react';
import type { Punch } from '@/lib/api';

type Props = {
  employeeId: string;
  punches: Punch[];
};

function toDateInputValue(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function sameDay(dateISO: string, yyyyMmDd: string): boolean {
  const d = new Date(dateISO);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}` === yyyyMmDd;
}

function formatTime(dateString: string): string {
  return new Date(dateString).toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  });
}

function getPunchTypeColor(type: string): string {
  switch (type.toLowerCase()) {
    case 'in':
      return 'bg-green-100 text-green-800';
    case 'out':
      return 'bg-red-100 text-red-800';
    default:
      return 'bg-gray-100 text-gray-800';
  }
}

export default function DateLogs({ employeeId, punches }: Props) {
  const today = toDateInputValue(new Date());
  const [selectedDate, setSelectedDate] = useState<string>(today);

  // Build distinct available dates (yyyy-mm-dd) from punches for quick selection
  const availableDates = useMemo(() => {
    const set = new Set<string>();
    for (const p of punches) {
      const d = new Date(p.punchTime);
      set.add(toDateInputValue(d));
    }
    return Array.from(set).sort((a, b) => (a < b ? 1 : -1));
  }, [punches]);

  const filtered = useMemo(() => {
    return punches
      .filter(p => sameDay(p.punchTime, selectedDate))
      .sort((a, b) => new Date(a.punchTime).getTime() - new Date(b.punchTime).getTime());
  }, [punches, selectedDate]);

  return (
    <div className="bg-white rounded-xl shadow-sm border">
      <div className="px-6 py-4 border-b flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-xl font-semibold text-gray-900">Attendance Logs</h2>
          <p className="text-gray-600 text-sm mt-1">View logs for a specific date</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <label className="text-sm text-gray-600">Date</label>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
              max={today}
            />
          </div>
          {availableDates.length > 0 && (
            <select
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
            >
              <option value={today}>Today</option>
              {availableDates.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          )}
        </div>
      </div>

      {filtered.length > 0 ? (
        <div className="p-6">
          <div className="flex items-center gap-2 mb-4">
            <Calendar className="h-4 w-4 text-gray-400" />
            <h3 className="font-semibold text-gray-900">{selectedDate}</h3>
            <span className="text-sm text-gray-500">({filtered.length} punches)</span>
          </div>
          <div className="grid gap-3">
            {filtered.map((punch, index) => (
              <div key={punch.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center gap-4">
                  <div className="w-8 h-8 bg-white rounded-full flex items-center justify-center text-sm font-semibold text-gray-600">
                    {index + 1}
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900">{formatTime(punch.punchTime)}</p>
                    <p className="text-sm text-gray-500">Device: {punch.deviceId}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${getPunchTypeColor(punch.punchType)}`}>
                    {punch.punchType}
                  </span>
                  {punch.biometricType && punch.biometricType !== 'UNKNOWN' && (
                    <span className="text-xs text-gray-500 bg-gray-200 px-2 py-1 rounded">
                      {punch.biometricType}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="p-12 text-center">
          <Clock className="h-16 w-16 mx-auto mb-4 text-gray-300" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">No Records for {selectedDate}</h3>
          <p className="text-gray-500 mb-6">Try selecting another date.</p>
          <div className="text-sm text-gray-400">
            <p>
              Make sure the employee ID <span className="font-mono font-semibold">#{employeeId}</span> is registered on the biometric device.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}


