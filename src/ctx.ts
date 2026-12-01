import type { Employee, LeaveRequest, Settings, LeaveDoc, ChangeRequest } from './lib';

export interface Ctx {
  emps: Employee[];
  reqs: LeaveRequest[];
  me: Employee;
  empById: Map<string, Employee>;
  upsertReq: (r: LeaveRequest, msg: string, prev?: LeaveRequest | null) => Promise<void>;
  upsertEmp: (e: Employee, msg: string, prev?: Employee | null) => Promise<void>;
  deleteReq: (r: LeaveRequest) => Promise<void>;
  settings: Settings;
  isAdmin: boolean;
  audit: (action: string, detail: string) => void;
  bulkEmps: (list: Employee[], msg: string) => Promise<void>;
  userEmail: string;
  updateSettings: (s: Settings, msg: string) => Promise<void>;
  docs: LeaveDoc[];
  upsertDoc: (d: LeaveDoc, msg: string) => Promise<void>;
  changes: ChangeRequest[];
  upsertChange: (c: ChangeRequest, msg: string) => Promise<void>;
  clearAllRequests: () => Promise<void>;
  clearSampleEmployees: () => Promise<void>;
}
