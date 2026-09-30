import db from '../../config/database.js';
import { Promotion } from './promotion.entity.js';

export class PromotionRepository {
  create = async (data, client = db) => {
    const query = `
      INSERT INTO promotion (
        promotion_code, promotion_name, promotion_type, voucher_code,
        category_id, product_id, branch_id,
        discount_percentage, start_date, end_date
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      RETURNING *;
    `;
    const { rows } = await client.query(query, [
      data.code,
      data.name,
      data.type || Promotion.TYPES.AUTO,
      data.voucherCode || null,
      data.categoryId || null,
      data.productId || null,
      data.branchId || null,
      data.discountPercentage,
      data.startDate,
      data.endDate,
    ]);
    return new Promotion(rows[0]);
  };

  findAll = async (client = db) => {
    const query = `
      SELECT 
        pr.*,
        c.category_code, c.category_name,
        p.product_code, p.product_name,
        b.branch_code, b.branch_name
      FROM promotion pr
      LEFT JOIN category c ON pr.category_id = c.category_id
      LEFT JOIN product p ON pr.product_id = p.product_id
      LEFT JOIN branch b ON pr.branch_id = b.branch_id
      WHERE pr.deleted_at IS NULL
      ORDER BY pr.promotion_id DESC;
    `;
    const { rows } = await client.query(query);
    if (rows.length === 0) return [];
    return rows.map(item => new Promotion(item));
  };

  findByCode = async (code, client = db) => {
    const query = `
      SELECT 
        pr.*,
        c.category_code, c.category_name,
        p.product_code, p.product_name,
        b.branch_code, b.branch_name
      FROM promotion pr
      LEFT JOIN category c ON pr.category_id = c.category_id
      LEFT JOIN product p ON pr.product_id = p.product_id
      LEFT JOIN branch b ON pr.branch_id = b.branch_id
      WHERE pr.promotion_code = $1 AND pr.deleted_at IS NULL
      LIMIT 1;
    `;
    const { rows } = await client.query(query, [code]);
    if (rows.length === 0) return null;
    return new Promotion(rows[0]);
  };

  findByVoucherCode = async (voucherCode, client = db) => {
    const query = `
      SELECT 
        pr.*,
        c.category_code, c.category_name,
        p.product_code, p.product_name,
        b.branch_code, b.branch_name
      FROM promotion pr
      LEFT JOIN category c ON pr.category_id = c.category_id
      LEFT JOIN product p ON pr.product_id = p.product_id
      LEFT JOIN branch b ON pr.branch_id = b.branch_id
      WHERE pr.voucher_code = $1 AND pr.deleted_at IS NULL
      LIMIT 1;
    `;
    const { rows } = await client.query(query, [voucherCode]);
    if (rows.length === 0) return null;
    return new Promotion(rows[0]);
  };

  update = async (code, updateData, client = db) => {
    const query = `
      UPDATE promotion
      SET 
        promotion_name = COALESCE($1, promotion_name),
        promotion_type = COALESCE($2, promotion_type),
        voucher_code = COALESCE($3, voucher_code),
        category_id = COALESCE($4, category_id),
        product_id = COALESCE($5, product_id),
        branch_id = COALESCE($6, branch_id),
        discount_percentage = COALESCE($7, discount_percentage),
        start_date = COALESCE($8, start_date),
        end_date = COALESCE($9, end_date),
        updated_at = CURRENT_TIMESTAMP
      WHERE promotion_code = $10 AND deleted_at IS NULL
      RETURNING *;
    `;
    const { rows } = await client.query(query, [
      updateData.name ?? null,
      updateData.type ?? null,
      updateData.voucherCode ?? null,
      updateData.categoryId ?? null,
      updateData.productId ?? null,
      updateData.branchId ?? null,
      updateData.discountPercentage ?? null,
      updateData.startDate ?? null,
      updateData.endDate ?? null,
      code,
    ]);
    if (rows.length === 0) return null;
    return new Promotion(rows[0]);
  };

  deleteByCode = async (code, client = db) => {
    const query = `
      UPDATE promotion 
      SET deleted_at = CURRENT_TIMESTAMP 
      WHERE promotion_code = $1 AND deleted_at IS NULL;
    `;
    const { rowCount } = await client.query(query, [code]);
    return rowCount >= 1;
  };
}