"use client";
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { UserPlus, ArrowLeft, CheckCircle, AlertCircle } from 'lucide-react';
import Link from 'next/link';
import { createEmployee, Employee } from '@/lib/api';

export default function NewEmployeePage() {
  const router = useRouter();
  const [form, setForm] = useState<Employee>({ employeeId: '', name: '', dob: '', department: '', role: '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const onChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
    setError(null);
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(false);
    
    try {
      if (!form.employeeId.trim()) throw new Error('Employee ID is required');
      if (!form.name.trim()) throw new Error('Name is required');
      if (form.employeeId.length < 2) throw new Error('Employee ID must be at least 2 characters');
      if (form.name.length < 2) throw new Error('Name must be at least 2 characters');
      
      await createEmployee(form);
      setSuccess(true);
      setTimeout(() => {
        router.push('/employees');
      }, 1500);
    } catch (err: any) {
      setError(err.message || 'Failed to save employee');
    } finally {
      setSaving(false);
    }
  };

  if (success) {
    return (
      <div className="max-w-2xl mx-auto">
        <div className="bg-white rounded-xl shadow-sm border p-8 text-center">
          <CheckCircle className="h-16 w-16 text-green-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Employee Added Successfully!</h2>
          <p className="text-gray-600 mb-6">The employee has been added to the system and can now use the biometric device.</p>
          <div className="text-sm text-gray-500">
            <p>Employee ID: <span className="font-mono font-semibold">{form.employeeId}</span></p>
            <p>Name: <span className="font-semibold">{form.name}</span></p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-6">
        <Link href="/employees" className="inline-flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-4">
          <ArrowLeft className="h-4 w-4" />
          Back to Employees
        </Link>
        <div className="flex items-center gap-3">
          <div className="p-2 bg-blue-100 rounded-lg">
            <UserPlus className="h-6 w-6 text-blue-600" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Add New Employee</h1>
            <p className="text-gray-600 mt-1">Create a new employee profile for attendance tracking</p>
          </div>
        </div>
      </div>

      <form onSubmit={onSubmit} className="bg-white rounded-xl shadow-sm border p-6 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Employee ID <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <input 
                name="employeeId" 
                value={form.employeeId} 
                onChange={onChange}
                placeholder="e.g., 240, EMP001"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono" 
                required 
              />
            </div>
            <p className="text-xs text-gray-500 mt-1">This ID must match the device user ID for biometric access</p>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Full Name <span className="text-red-500">*</span>
            </label>
            <input 
              name="name" 
              value={form.name} 
              onChange={onChange}
              placeholder="e.g., John Doe"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent" 
              required 
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Date of Birth</label>
            <input 
              type="date" 
              name="dob" 
              value={form.dob} 
              onChange={onChange}
              max={new Date().toISOString().split('T')[0]}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent" 
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Department</label>
            <select 
              name="department" 
              value={form.department} 
              onChange={onChange}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">Select Department</option>
              <option value="php">PHP Development</option>
              <option value="wordpress">WordPress</option>
              <option value="node">Node.js</option>
              <option value="react">React Development</option>
              <option value="design">Design</option>
              <option value="marketing">Marketing</option>
              <option value="hr">Human Resources</option>
              <option value="admin">Administration</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Role/Position</label>
          <input 
            name="role" 
            value={form.role} 
            onChange={onChange}
            placeholder="e.g., Senior Developer, Designer, Manager"
            className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent" 
          />
        </div>

        {error && (
          <div className="flex items-center gap-2 p-4 bg-red-50 border border-red-200 rounded-lg">
            <AlertCircle className="h-5 w-5 text-red-500" />
            <span className="text-red-700">{error}</span>
          </div>
        )}

        <div className="flex gap-3 pt-4">
          <button 
            type="submit" 
            disabled={saving || !form.employeeId.trim() || !form.name.trim()}
            className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {saving ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                Saving...
              </>
            ) : (
              <>
                <UserPlus className="h-4 w-4" />
                Add Employee
              </>
            )}
          </button>
          <Link 
            href="/employees"
            className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
          >
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}
