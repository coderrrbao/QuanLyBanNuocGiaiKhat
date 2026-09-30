// src/entities/role.entity.js

export class Role {
  constructor(data = {}) {
    this.id = data.id ?? (data.roleId ? Number(data.roleId) : null);
    this.code = (data.code ?? data.roleCode)?.trim();
    this.name = (data.name ?? data.roleName)?.trim();
    this.allowedPlatform = data.allowedPlatform ?? data.allowedPlatform ?? Role.PLATFORMS.POS;

    const rawCreated = data.createdAt ?? data.createdAt;
    this.createdAt = rawCreated ? new Date(rawCreated) : null;

    const rawUpdated = data.updatedAt ?? data.updatedAt;
    this.updatedAt = rawUpdated ? new Date(rawUpdated) : null;

    const rawDeleted = data.deletedAt ?? data.deletedAt;
    this.deletedAt = rawDeleted ? new Date(rawDeleted) : null;
  }

  static CODES = Object.freeze({
    ADMIN: 'ADMIN',
    MANAGER: 'MANAGER',
    CASHIER: 'CASHIER',
  });

  static PLATFORMS = Object.freeze({
    adminPortal: 'adminPortal',
    POS: 'POS',
  });

  isAdmin() {
    return this.code === Role.CODES.ADMIN;
  }

  isManager() {
    return this.code === Role.CODES.MANAGER;
  }

  isCashier() {
    return this.code === Role.CODES.CASHIER;
  }

  canAccessAdminPortal() {
    return this.allowedPlatform === Role.PLATFORMS.adminPortal || this.isAdmin();
  }

  canAccessPos() {
    return this.allowedPlatform === Role.PLATFORMS.POS || this.isAdmin();
  }

  toJSON() {
    return {
      code: this.code,
      name: this.name,
      allowedPlatform: this.allowedPlatform,
    };
  }
}