import Link from 'next/link';
import { Activity, Users, UserPlus, Clock, Calendar } from 'lucide-react';

export default function Home() {
  return (
    <div className="space-y-8">
      {/* Hero */}
      <div className="bg-white rounded-xl shadow-sm border p-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Welcome to ESSL Attendance</h1>
            <p className="text-gray-600 mt-2">
              Track biometric punches, view employee attendance, and manage your team.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link href="/employees" className="inline-flex items-center gap-2 px-5 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
                <Users className="h-4 w-4" />
                View Employees
              </Link>
              <Link href="/employees/new" className="inline-flex items-center gap-2 px-5 py-3 border border-gray-300 rounded-lg hover:bg-gray-50 text-gray-800">
                <UserPlus className="h-4 w-4" />
                Add Employee
              </Link>
            </div>
          </div>
          <div className="hidden md:block p-4 bg-blue-50 rounded-lg">
            <Activity className="h-10 w-10 text-blue-600" />
          </div>
        </div>
      </div>

      {/* Quick stats (static placeholders) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-xl shadow-sm border p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Employees</p>
              <p className="text-3xl font-bold text-gray-900 mt-2">—</p>
            </div>
            <div className="p-3 bg-blue-100 rounded-lg">
              <Users className="h-6 w-6 text-blue-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Today Punches</p>
              <p className="text-3xl font-bold text-gray-900 mt-2">—</p>
            </div>
            <div className="p-3 bg-green-100 rounded-lg">
              <Clock className="h-6 w-6 text-green-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Tracked Days</p>
              <p className="text-3xl font-bold text-gray-900 mt-2">—</p>
            </div>
            <div className="p-3 bg-emerald-100 rounded-lg">
              <Calendar className="h-6 w-6 text-emerald-600" />
            </div>
          </div>
        </div>
      </div>

      {/* Shortcuts */}
      <div className="bg-white rounded-xl shadow-sm border p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Quick Links</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <Link href="/employees" className="p-4 border rounded-lg hover:bg-gray-50">
            <div className="font-medium text-gray-900">Employees</div>
            <div className="text-sm text-gray-600">Browse and manage employees</div>
          </Link>
          <Link href="/employees/new" className="p-4 border rounded-lg hover:bg-gray-50">
            <div className="font-medium text-gray-900">Add Employee</div>
            <div className="text-sm text-gray-600">Register a new team member</div>
          </Link>
        </div>
      </div>
    </div>
  );
}
