import './globals.css'
import type { Metadata } from 'next'
import Link from 'next/link'
import { Users, Home, UserPlus, Clock } from 'lucide-react'

export const metadata: Metadata = {
  title: 'ESSL Attendance Dashboard',
  description: 'Manage employees and view attendance logs',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-gray-50">
        <header className="border-b bg-white shadow-sm">
          <nav className="container mx-auto px-4 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Clock className="h-6 w-6 text-blue-600" />
                <span className="text-xl font-bold text-gray-900">ESSL Attendance</span>
              </div>
              <div className="flex items-center gap-6">
                <Link href="/" className="flex items-center gap-2 text-gray-600 hover:text-blue-600 transition-colors">
                  <Home className="h-4 w-4" />
                  Dashboard
                </Link>
                <Link href="/employees" className="flex items-center gap-2 text-gray-600 hover:text-blue-600 transition-colors">
                  <Users className="h-4 w-4" />
                  Employees
                </Link>
                <Link href="/employees/new" className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors">
                  <UserPlus className="h-4 w-4" />
                  Add Employee
                </Link>
              </div>
            </div>
          </nav>
        </header>
        <main className="container mx-auto px-4 py-8">
          {children}
        </main>
      </body>
    </html>
  )
}
