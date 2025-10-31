export type Employee = {
  employeeId: string;
  name: string;
  dob?: string;
  department?: string;
  role?: string;
};

export type Punch = {
  id: number;
  employeeId: string;
  deviceId: string;
  punchTime: string; // ISO
  punchType: string;
  biometricType?: string;
};

const BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:3000';

// Local fallback storage key
const LS_EMPLOYEES = 'essl_employees';

function readLocalEmployees(): Employee[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(LS_EMPLOYEES);
    if (!raw) return [];
    return JSON.parse(raw) as Employee[];
  } catch {
    return [];
  }
}

function writeLocalEmployees(employees: Employee[]) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(LS_EMPLOYEES, JSON.stringify(employees));
}

export async function listEmployees(): Promise<Employee[]> {
  // Backend route not implemented yet; use local fallback
  try {
    const res = await fetch(`${BASE_URL}/api/employees`, { cache: 'no-store' });
    if (!res.ok) throw new Error('no employees endpoint');
    return (await res.json()) as Employee[];
  } catch {
    return readLocalEmployees();
  }
}

export async function createEmployee(emp: Employee): Promise<Employee> {
  // Try backend first
  try {
    const res = await fetch(`${BASE_URL}/api/employees`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(emp)
    });
    if (!res.ok) throw new Error('create failed');
    return (await res.json()) as Employee;
  } catch {
    const existing = readLocalEmployees();
    const updated = [...existing.filter(e => e.employeeId !== emp.employeeId), emp];
    writeLocalEmployees(updated);
    return emp;
  }
}

export async function getEmployee(employeeId: string): Promise<Employee | null> {
  try {
    const res = await fetch(`${BASE_URL}/api/employees/${encodeURIComponent(employeeId)}`, { cache: 'no-store' });
    if (!res.ok) throw new Error('employee not found');
    return (await res.json()) as Employee;
  } catch {
    const all = await listEmployees();
    return all.find(e => e.employeeId === employeeId) || null;
  }
}

export async function listPunches(employeeId: string): Promise<Punch[]> {
  try {
    console.log("RUNNIING HERE")
    const url = new URL(`${BASE_URL}/api/punches`);
    url.searchParams.set('employeeId', employeeId);
    url.searchParams.set('limit', '200');
    const res = await fetch(url.toString(), { cache: 'no-store' });
    if (!res.ok) throw new Error('punches failed');
    const json = await res.json();
    return (json.data || []) as Punch[];
  } catch {
    return [];
  }
}

