export class Employee {
  constructor(data = {}) {
    this.id = data.id ?? (data.employeeId ? Number(data.employeeId) : null);
    this.code = (data.code ?? data.employeeCode)?.trim() || null;
    this.fullName = (data.fullName ?? data.fullName)?.trim() || null;
    this.gender = data.gender ?? null;

    const rawDob = data.dob;
    this.dob = rawDob ? new Date(rawDob) : null;

    this.phoneNumber = (data.phoneNumber ?? data.phoneNumber)?.trim() || null;
    this.pinCode = data.pinCode ?? data.pinCode ?? null;
    this.imageUrl = (data.imageUrl ?? data.imageUrl)?.trim() || null;

    // Gom object Role
    const roleId = data.role?.id ?? data.roleId ?? (data.roleId ? Number(data.roleId) : null);
    const roleCode = (data.role?.code ?? data.roleCode ?? data.roleCode)?.trim() || null;
    const roleName = (data.role?.name ?? data.roleName ?? data.roleName)?.trim() || null;
    const allowedPlatform = data.role?.allowedPlatform ?? data.allowedPlatform ?? data.allowedPlatform ?? null;

    this.role = (roleId || roleCode)
      ? { id: roleId, code: roleCode, name: roleName, allowedPlatform }
      : null;

    // Gom object Branch (Admin chuỗi thì branch là null)
    const branchId = data.branch?.id ?? data.branchId ?? (data.branchId ? Number(data.branchId) : null);
    const branchCode = (data.branch?.code ?? data.branchCode ?? data.branchCode)?.trim() || null;
    const branchName = (data.branch?.name ?? data.branchName ?? data.branchName)?.trim() || null;

    this.branch = (branchId || branchCode)
      ? { id: branchId, code: branchCode, name: branchName }
      : null;

    const rawCreated = data.createdAt ?? data.createdAt;
    this.createdAt = rawCreated ? new Date(rawCreated) : null;

    const rawUpdated = data.updatedAt ?? data.updatedAt;
    this.updatedAt = rawUpdated ? new Date(rawUpdated) : null;

    const rawDeleted = data.deletedAt ?? data.deletedAt;
    this.deletedAt = rawDeleted ? new Date(rawDeleted) : null;
  }

  isAdmin() {
    return this.role?.code === 'ADMIN';
  }

  toJSON() {
    return {
      code: this.code,
      fullName: this.fullName,
      gender: this.gender,
      dob: this.dob ? this.dob.toISOString().slice(0, 10) : null,
      phoneNumber: this.phoneNumber,
      imageUrl: this.imageUrl,
      role: this.role
        ? {
            code: this.role.code,
            name: this.role.name,
            allowedPlatform: this.role.allowedPlatform,
          }
        : null,
      branch: this.branch
        ? {
            code: this.branch.code,
            name: this.branch.name,
          }
        : null,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    };
  }
}