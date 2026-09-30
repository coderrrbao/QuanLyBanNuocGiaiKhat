import db from '../../config/database.js';
import { MembershipTier } from './membershipTier.entity.js';

export class MembershipTierRepository {
  create = async (tierData, client = db) => {
    const query = `
      INSERT INTO membership_tier (
        tier_code, tier_name, discount_percentage, min_spending_required
      )
      VALUES ($1, $2, $3, $4)
      RETURNING *;
    `;
    const { rows } = await client.query(query, [
      tierData.code,
      tierData.name,
      tierData.discountPercentage,
      tierData.minSpendingRequired,
    ]);

    return new MembershipTier(rows[0]);
  };

  findAll = async (client = db) => {
    const query = `
      SELECT * FROM membership_tier 
      WHERE deleted_at IS NULL 
      ORDER BY min_spending_required ASC, tier_id ASC;
    `;
    const { rows } = await client.query(query);
    if (rows.length === 0) return [];
    return rows.map(item => new MembershipTier(item));
  };

  findByCode = async (code, client = db) => {
    const query = `
      SELECT * FROM membership_tier 
      WHERE tier_code = $1 AND deleted_at IS NULL 
      LIMIT 1;
    `;
    const { rows } = await client.query(query, [code]);
    if (rows.length === 0) return null;
    return new MembershipTier(rows[0]);
  };

  update = async (code, updateData, client = db) => {
    const query = `
      UPDATE membership_tier
      SET 
        tier_name = COALESCE($1, tier_name),
        discount_percentage = COALESCE($2, discount_percentage),
        min_spending_required = COALESCE($3, min_spending_required),
        updated_at = CURRENT_TIMESTAMP
      WHERE tier_code = $4 AND deleted_at IS NULL
      RETURNING *;
    `;
    const { rows } = await client.query(query, [
      updateData.name ?? null,
      updateData.discountPercentage ?? null,
      updateData.minSpendingRequired ?? null,
      code,
    ]);

    if (rows.length === 0) return null;
    return new MembershipTier(rows[0]);
  };

  deleteByCode = async (code, client = db) => {
    const query = `
      UPDATE membership_tier 
      SET deleted_at = CURRENT_TIMESTAMP 
      WHERE tier_code = $1 AND deleted_at IS NULL;
    `;
    const { rowCount } = await client.query(query, [code]);
    return rowCount >= 1;
  };
}