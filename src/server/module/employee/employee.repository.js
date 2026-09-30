import db from '../../config/database.js';
import { Employee } from './employee.entity.js';

export class EmployeeRepository {
  create = async (employeeData, client = db) => {
    const query = `
      INSERT INTO employee (
        employee_code, role_id, branch_id, full_name,
        gender, dob, phone_number, pin_code, image_url
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING *;
    `;
    const { rows } = await client.query(query, [
      employeeData.code,
      employeeData.roleId,
      employeeData.branchId,
      employeeData.fullName,
      employeeData.gender,
      employeeData.dob,
      employeeData.phoneNumber,
      employeeData.pinCode,
      employeeData.imageUrl,
    ]);

    return new Employee(rows[0]);
  };

  findAll = async (client = db) => {
    const query = `
      SELECT 
        e.*,
        r.role_code, r.role_name, r.allowed_platform,
        b.branch_code, b.branch_name
      FROM employee e
      LEFT JOIN role r ON e.role_id = r.role_id
      LEFT JOIN branch b ON e.branch_id = b.branch_id
      WHERE e.deleted_at IS NULL
      ORDER BY e.employee_id DESC;
    `;
    const { rows } = await client.query(query);
    if (rows.length === 0) return [];
    return rows.map(row => new Employee(row));
  };

  getByCode = async (code, client = db) => {
    const query = `
      SELECT 
        e.*,
        r.role_code, r.role_name, r.allowed_platform,
        b.branch_code, b.branch_name
      FROM employee e
      LEFT JOIN role r ON e.role_id = r.role_id
      LEFT JOIN branch b ON e.branch_id = b.branch_id
      WHERE e.employee_code = $1 AND e.deleted_at IS NULL
      LIMIT 1;
    `;
    const { rows } = await client.query(query, [code]);
    if (rows.length === 0) return null;
    return new Employee(rows[0]);
  };

  findByPhoneWithPin = async (phoneNumber, client = db) => {
    const query = `
      SELECT 
        e.*,
        r.role_code, r.role_name, r.allowed_platform,
        b.branch_code, b.branch_name
      FROM employee e
      LEFT JOIN role r ON e.role_id = r.role_id
      LEFT JOIN branch b ON e.branch_id = b.branch_id
      WHERE e.phone_number = $1 AND e.deleted_at IS NULL
      LIMIT 1;
    `;
    const { rows } = await client.query(query, [phoneNumber]);
    if (rows.length === 0) return null;
    return new Employee(rows[0]);
  };

  update = async (code, updateData, client = db) => {
    const query = `
      UPDATE employee
      SET 
        full_name = COALESCE($1, full_name),
        gender = COALESCE($2, gender),
        dob = COALESCE($3, dob),
        image_url = COALESCE($4, image_url),
        role_id = COALESCE($5, role_id),
        branch_id = COALESCE($6, branch_id),
        updated_at = CURRENT_TIMESTAMP
      WHERE employee_code = $7 AND deleted_at IS NULL
      RETURNING *;
    `;
    const { rows } = await client.query(query, [
      updateData.fullName ?? null,
      updateData.gender ?? null,
      updateData.dob ?? null,
      updateData.imageUrl ?? null,
      updateData.roleId ?? null,
      updateData.branchId ?? null,
      code,
    ]);
    if (rows.length === 0) return null;
    return new Employee(rows[0]);
  };

  updatePin = async (code, hashedPin, client = db) => {
    const query = `
      UPDATE employee
      SET pin_code = $1, updated_at = CURRENT_TIMESTAMP
      WHERE employee_code = $2 AND deleted_at IS NULL;
    `;
    const { rowCount } = await client.query(query, [hashedPin, code]);
    return rowCount >= 1;
  };

  deleteByCode = async (code, client = db) => {
    const query = `
      UPDATE employee 
      SET deleted_at = CURRENT_TIMESTAMP 
      WHERE employee_code = $1 AND deleted_at IS NULL;
    `;
    const { rowCount } = await client.query(query, [code]);
    return rowCount >= 1;
  };
}