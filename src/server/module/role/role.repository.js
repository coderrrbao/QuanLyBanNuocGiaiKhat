// src/repositories/role.repository.js
import db from '../../config/database.js';
import { Role } from './role.entity.js';

export class RoleRepository {
  create = async (roleData, client = db) => {
    const query = `
      INSERT INTO role (role_code, role_name, allowed_platform)
      VALUES ($1, $2, $3)
      RETURNING *;
    `;
    const { rows } = await client.query(query, [
      roleData.code,
      roleData.name,
      roleData.allowedPlatform || Role.PLATFORMS.POS,
    ]);
    return new Role(rows[0]);
  };

  findAll = async (client = db) => {
    const query = `
      SELECT * FROM role 
      WHERE deleted_at IS NULL 
      ORDER BY role_id ASC;
    `;
    const { rows } = await client.query(query);
    if (rows.length === 0) return [];
    return rows.map(item => new Role(item));
  };

  findByCode = async (code, client = db) => {
    const query = `
      SELECT * FROM role 
      WHERE role_code = $1 AND deleted_at IS NULL 
      LIMIT 1;
    `;
    const { rows } = await client.query(query, [code]);
    if (rows.length === 0) return null;
    return new Role(rows[0]);
  };

  update = async (code, updateData, client = db) => {
    const query = `
      UPDATE role 
      SET 
        role_name = COALESCE($1, role_name),
        allowed_platform = COALESCE($2, allowed_platform),
        updated_at = CURRENT_TIMESTAMP
      WHERE role_code = $3 AND deleted_at IS NULL
      RETURNING *;
    `;
    const { rows } = await client.query(query, [
      updateData.name || null,
      updateData.allowedPlatform || null,
      code,
    ]);
    if (rows.length === 0) return null;
    return new Role(rows[0]);
  };

  deleteByCode = async (code, client = db) => {
    const query = `
      UPDATE role 
      SET deleted_at = CURRENT_TIMESTAMP 
      WHERE role_code = $1 AND deleted_at IS NULL;
    `;
    const { rowCount } = await client.query(query, [code]);
    return rowCount >= 1;
  };
}