import Link from 'next/link';
import { ArrowLeft, Clock, Calendar, User, Activity } from 'lucide-react';
import { listPunches, getEmployee } from '@/lib/api';
import DateLogs from './date-logs';

export default async function EmployeeDetailPage({ params }: { params: Promise<{ employeeId: string }> }) {
  const { employeeId } = await params;
  const employee = await getEmployee(employeeId);
  const punches = await listPunches(employeeId);

  // Group punches by date for better visualization
  const punchesByDate = punches.reduce((acc, punch) => {
    const date = new Date(punch.punchTime).toDateString();
    if (!acc[date]) acc[date] = [];
    acc[date].push(punch);
    return acc;
  }, {} as Record<string, typeof punches>);

  const formatTime = (dateString: string) => {
    return new Date(dateString).toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit',
      hour12: true 
    });
  };

  const getPunchTypeColor = (type: string) => {
    switch (type.toLowerCase()) {
      case 'in': return 'bg-green-100 text-green-800';
      case 'out': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <Link href="/employees" className="inline-flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-4">
          <ArrowLeft className="h-4 w-4" />
          Back to Employees
        </Link>
        
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center">
            <User className="h-8 w-8 text-blue-600" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">{employee?.name || 'Unknown Employee'}</h1>
            <div className="flex items-center gap-4 mt-2 text-gray-600">
              <span className="font-mono text-lg">#{employeeId}</span>
              {employee?.department && (
                <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                  employee.department === 'php' ? 'bg-purple-100 text-purple-800' :
                  employee.department === 'wordpress' ? 'bg-blue-100 text-blue-800' :
                  employee.department === 'node' ? 'bg-green-100 text-green-800' :
                  employee.department === 'react' ? 'bg-cyan-100 text-cyan-800' :
                  'bg-gray-100 text-gray-800'
                }`}>
                  {employee.department}
                </span>
              )}
              {employee?.role && (
                <span className="text-sm">{employee.role}</span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-xl shadow-sm border p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Punches</p>
              <p className="text-3xl font-bold text-gray-900 mt-2">{punches.length}</p>
            </div>
            <div className="p-3 bg-blue-100 rounded-lg">
              <Activity className="h-6 w-6 text-blue-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Days Tracked</p>
              <p className="text-3xl font-bold text-green-600 mt-2">{Object.keys(punchesByDate).length}</p>
            </div>
            <div className="p-3 bg-green-100 rounded-lg">
              <Calendar className="h-6 w-6 text-green-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Last Punch</p>
              <p className="text-lg font-semibold text-gray-900 mt-2">
                {punches.length > 0 ? formatTime(punches[0].punchTime) : '--'}
              </p>
            </div>
            <div className="p-3 bg-purple-100 rounded-lg">
              <Clock className="h-6 w-6 text-purple-600" />
            </div>
          </div>
        </div>
      </div>

      {/* Attendance Logs (with date filter) */}
      <DateLogs
        employeeId={employeeId}
        punches={punches}
      />
    </div>
  );
}
