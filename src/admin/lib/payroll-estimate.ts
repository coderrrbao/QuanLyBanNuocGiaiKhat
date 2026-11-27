import type { EmployeeRecord } from './api/employee'
import type { WorkShiftRecord } from './api/workShift'

function actualShiftHours(shift: WorkShiftRecord) {
  if (!shift.closeTime) return null
  const duration = (new Date(shift.closeTime).getTime() - new Date(shift.openTime).getTime()) / 3600000
  return duration > 0 ? duration : null
}

export function estimatedShiftHours(shift: WorkShiftRecord) {
  return actualShiftHours(shift) ?? 8
}

export function shiftsExceeding12Hours(shifts: WorkShiftRecord[]) {
  return shifts.filter(shift => (actualShiftHours(shift) ?? 0) > 12)
}

export function estimateHourlyPayroll(shifts: WorkShiftRecord[], employees: EmployeeRecord[]) {
  const hourlyWages = new Map(employees.map(employee => [employee.employeeId, employee.hourlyWage]))

  return shifts.reduce((estimate, shift) => {
    const hourlyWage = shift.employeeId === null ? null : hourlyWages.get(shift.employeeId)
    if (hourlyWage === null || hourlyWage === undefined) {
      return { ...estimate, unconfiguredShiftCount: estimate.unconfiguredShiftCount + 1 }
    }

    return {
      amount: estimate.amount + estimatedShiftHours(shift) * Number(hourlyWage),
      unconfiguredShiftCount: estimate.unconfiguredShiftCount,
    }
  }, { amount: 0, unconfiguredShiftCount: 0 })
}
