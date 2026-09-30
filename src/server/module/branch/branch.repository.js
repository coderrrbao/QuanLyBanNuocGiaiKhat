import db from '../../config/database.js';
import { Branch } from './branch.entity.js';

export class BranchRepository {
  create = async (branchData, client = db) => {
    const query = `
      INSERT INTO branch (
        branch_code, branch_name, phone_number, tax_code, legal_entity_name,
        tax_declaration_model, tax_period_type, default_vat_rate, is_prices_vat_inclusive,
        default_initial_balance, opening_time, closing_time, address,
        is_central_hub, is_active
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
      RETURNING *;
    `;
    const { rows } = await client.query(query, [
      branchData.code,
      branchData.name,
      branchData.phoneNumber,
      branchData.taxCode,
      branchData.legalEntityName,
      branchData.taxDeclarationModel,
      branchData.taxPeriodType,
      branchData.defaultVatRate,
      branchData.isPricesVatInclusive,
      branchData.defaultInitialBalance,
      branchData.openingTime,
      branchData.closingTime,
      branchData.address,
      branchData.isCentralHub,
      branchData.isActive,
    ]);

    return new Branch(rows[0]);
  };

  findAll = async (client = db) => {
    const query = `
      SELECT * FROM branch 
      WHERE deleted_at IS NULL 
      ORDER BY branch_id ASC;
    `;
    const { rows } = await client.query(query);
    if (rows.length === 0) return [];
    return rows.map(item => new Branch(item));
  };

  findByCode = async (code, client = db) => {
    const query = `
      SELECT * FROM branch 
      WHERE branch_code = $1 AND deleted_at IS NULL 
      LIMIT 1;
    `;
    const { rows } = await client.query(query, [code]);
    if (rows.length === 0) return null;
    return new Branch(rows[0]);
  };

  update = async (code, updateData, client = db) => {
    const query = `
      UPDATE branch
      SET 
        branch_name = COALESCE($1, branch_name),
        phone_number = COALESCE($2, phone_number),
        tax_code = COALESCE($3, tax_code),
        legal_entity_name = COALESCE($4, legal_entity_name),
        tax_declaration_model = COALESCE($5, tax_declaration_model),
        tax_period_type = COALESCE($6, tax_period_type),
        default_vat_rate = COALESCE($7, default_vat_rate),
        is_prices_vat_inclusive = COALESCE($8, is_prices_vat_inclusive),
        default_initial_balance = COALESCE($9, default_initial_balance),
        opening_time = COALESCE($10, opening_time),
        closing_time = COALESCE($11, closing_time),
        address = COALESCE($12, address),
        is_central_hub = COALESCE($13, is_central_hub),
        is_active = COALESCE($14, is_active),
        updated_at = CURRENT_TIMESTAMP
      WHERE branch_code = $15 AND deleted_at IS NULL
      RETURNING *;
    `;
    const { rows } = await client.query(query, [
      updateData.name ?? null,
      updateData.phoneNumber ?? null,
      updateData.taxCode ?? null,
      updateData.legalEntityName ?? null,
      updateData.taxDeclarationModel ?? null,
      updateData.taxPeriodType ?? null,
      updateData.defaultVatRate ?? null,
      updateData.isPricesVatInclusive ?? null,
      updateData.defaultInitialBalance ?? null,
      updateData.openingTime ?? null,
      updateData.closingTime ?? null,
      updateData.address ?? null,
      updateData.isCentralHub ?? null,
      updateData.isActive ?? null,
      code,
    ]);

    if (rows.length === 0) return null;
    return new Branch(rows[0]);
  };

  deleteByCode = async (code, client = db) => {
    const query = `
      UPDATE branch 
      SET deleted_at = CURRENT_TIMESTAMP 
      WHERE branch_code = $1 AND deleted_at IS NULL;
    `;
    const { rowCount } = await client.query(query, [code]);
    return rowCount >= 1;
  };
}