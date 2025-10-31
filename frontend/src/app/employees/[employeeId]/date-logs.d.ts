declare module './date-logs' {
  import { ComponentType } from 'react';
  import type { Punch } from '@/lib/api';
  const Component: ComponentType<{ employeeId: string; punches: Punch[] }>;
  export default Component;
}


