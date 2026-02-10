export type UserRole = 'MASTER_ADMIN' | 'ADMIN' | 'EMPLOYEE' | 'MANAGER' | 'INDUSTRY_PARTNER';
export type BudgetCategory = 'Personnel' | 'Fringe' | 'Travel' | 'Equipment' | 'Supplies' | 'Contractual' | 'Marketing' | 'Other';

export interface ShiftModule {
  id: string;
  name: string;
  plannedStart: string;
  plannedEnd: string;
  actualStart?: string;
  actualEnd?: string;
}

export interface Shift {
  id: number;
  name: string;
  description: string;
  plannedStart: string;
  plannedEnd: string;
  plannedBudget: number;
  actualStart: string;
  actualEnd: string;
  actualBudget: number;
  expectedHours: number;
  modules?: ShiftModule[]; 
}

export interface Employee {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: UserRole;
  wage: number;
  companyName?: string;
  plannedProgramBudget?: number; 
  fteOperationalHours?: number;  
  managerId?: string;
  cohortId?: string;
  budgetCategory?: string; // Add this line here
}

// src/types.ts line 44
export interface TimeLog {
  id: string;
  employeeId: string;
  employeeName?: string; // Added to support dashboard displays
  cohortId: string; 
  budgetCategory?: BudgetCategory; 
  weekEnding: string; 
  billableHours: number;
  actualHours: number;
  hourlyRate?: number;    // Added to store rate at submission
  totalCost: number;      // FIXED: Added to resolve TS2339
  status: 'Pending' | 'Pending Manager' | 'Approved' | 'Rejected'; 
  journalEntry?: string; 
  equipmentCost?: number;
  equipmentReceiptUrl?: string;
  suppliesCost?: number;
  suppliesReceiptUrl?: string;
  createdAt: string;      // Added for sorting/history
}

export interface TravelRequest {
  id: string;
  employeeId: string;
  weekEnding: string; 
  lodgingCost: number;
  distanceMiles: number;
  totalReimbursement: number; 
  status: 'Pending' | 'Pending Manager' | 'Approved' | 'Rejected';
  attachmentName?: string;
  attachmentUrl?: string; 
}

export interface Cohort { 
  id: string;
  name: string;
  startDate: string; 
  endDate: string;   
  status: 'ACTIVE' | 'ARCHIVED' | 'UPCOMING';
  totalHoursBudget?: number; 
  budgetCap?: number; 
  cvLabel?: string;   
}

export interface BibleVerse {
  text: string;
  reference: string;
}

export interface AppState {
  shifts: Shift[];
  employees: Employee[];
  timeLogs: TimeLog[];
  travelRequests: TravelRequest[];
  cohorts: Cohort[];
  tooltips: { [key: string]: string };
}