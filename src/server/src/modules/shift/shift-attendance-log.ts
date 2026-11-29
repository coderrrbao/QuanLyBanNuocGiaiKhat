export class ShiftAttendanceLog {
  log_id!: number;
  branch_id!: number;
  shift_id!: number | null;
  employee_id!: number;
  action_type!: 'openShift' | 'closeShift';
  created_at!: Date | string;
}
