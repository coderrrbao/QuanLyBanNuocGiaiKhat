import db from '../../config/database.js';
import { Customer } from './customer.entity.js';

export class CustomerRepository {
  create = async (customerData, client = db) => {
    const query = `
      INSERT INTO customer (
        customer_code, phone_number, full_name, gender, tier_id
      )
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *;
    `;
    const { rows } = await client.query(query, [
      customerData.code,
      customerData.phoneNumber,
      customerData.fullName || null,
      customerData.gender || null,
      customerData.tierId || null,
    ]);

    return new Customer(rows[0]);
  };

  findAll = async (client = db) => {
    const query = `
      SELECT 
        c.*,
        t.tier_code, t.tier_name, t.discount_percentage
      FROM customer c
      LEFT JOIN membership_tier t ON c.tier_id = t.tier_id
      WHERE c.deleted_at IS NULL
      ORDER BY c.customer_id DESC;
    `;
    const { rows } = await client.query(query);
    if (rows.length === 0) return [];
    return rows.map(item => new Customer(item));
  };

  findByPhone = async (phoneNumber, client = db) => {
    const query = `
      SELECT 
        c.*,
        t.tier_code, t.tier_name, t.discount_percentage
      FROM customer c
      LEFT JOIN membership_tier t ON c.tier_id = t.tier_id
      WHERE c.phone_number = $1 AND c.deleted_at IS NULL
      LIMIT 1;
    `;
    const { rows } = await client.query(query, [phoneNumber]);
    if (rows.length === 0) return null;
    return new Customer(rows[0]);
  };

  findByCode = async (code, client = db) => {
    const query = `
      SELECT 
        c.*,
        t.tier_code, t.tier_name, t.discount_percentage
      FROM customer c
      LEFT JOIN membership_tier t ON c.tier_id = t.tier_id
      WHERE c.customer_code = $1 AND c.deleted_at IS NULL
      LIMIT 1;
    `;
    const { rows } = await client.query(query, [code]);
    if (rows.length === 0) return null;
    return new Customer(rows[0]);
  };

  updateByPhone = async (phone, updateData, client = db) => {
    const query = `
      UPDATE customer
      SET 
        full_name = COALESCE($1, full_name),
        gender = COALESCE($2, gender),
        tier_id = COALESCE($3, tier_id),
        updated_at = CURRENT_TIMESTAMP
      WHERE phone_number = $4 AND deleted_at IS NULL
      RETURNING *;
    `;
    const { rows } = await client.query(query, [
      updateData.fullName ?? null,
      updateData.gender ?? null,
      updateData.tierId ?? null,
      phone,
    ]);

    if (rows.length === 0) return null;
    return new Customer(rows[0]);
  };

  deleteByPhone = async (phone, client = db) => {
    const query = `
      UPDATE customer 
      SET deleted_at = CURRENT_TIMESTAMP 
      WHERE phone_number = $1 AND deleted_at IS NULL;
    `;
    const { rowCount } = await client.query(query, [phone]);
    return rowCount >= 1;
  };
}