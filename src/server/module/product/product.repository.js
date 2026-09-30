import db from '../../config/database.js';
import { Product } from './product.entity.js';
import { ToppingRepository } from '../topping/topping.repository.js';
import { AppError } from '../../common/error/AppError.js';

export class ProductRepository {
  #toppingRepository;

  constructor(toppingRepository = new ToppingRepository()) {
    this.#toppingRepository = toppingRepository;
  }


  getByCodes = async (codes) => {
    const query = ` `;
  }

  findCategoryIdByCode = async (categoryCode, client = db) => {
    const query = `
      SELECT category_id
      FROM category
      WHERE category_code = $1 AND deleted_at IS NULL
      LIMIT 1;
    `;
    const { rows } = await client.query(query, [categoryCode]);
    return rows[0]?.categoryId ?? null;
  };

  findToppingIdsByCodes = async (codes = [], client = db) => {
    if (codes.length === 0) return [];
    const { rows } = await client.query(
      'SELECT topping_id FROM topping WHERE topping_code = ANY($1) AND deleted_at IS NULL AND is_active = TRUE',
      [codes]
    );
    if (rows.length !== new Set(codes).size) {
      throw new AppError('Một hoặc nhiều topping không tồn tại hoặc đã ngừng hoạt động.', 400, 'invalidProductTopping');
    }
    return rows.map((row) => row.toppingId);
  };

  resolveBranchPrices = async (branchPrices = [], client = db) => {
    const resolvedPrices = [];
    for (const branchPrice of branchPrices) {
      const { rows } = await client.query(
        'SELECT branch_id FROM branch WHERE branch_code = $1 AND is_active = TRUE AND deleted_at IS NULL',
        [branchPrice.branchCode]
      );
      if (!rows.length) {
        throw new AppError(`Không tìm thấy chi nhánh đang hoạt động '${branchPrice.branchCode}'.`, 400, 'invalidProductBranch');
      }
      resolvedPrices.push({ branchId: rows[0].branchId, customPrice: branchPrice.customPrice });
    }
    return resolvedPrices;
  };

  resolveRecipeDetails = async (details = [], client = db) => {
    const resolvedDetails = [];
    for (const detail of details) {
      const isIngredient = detail.componentType === 'INGREDIENT';
      const query = isIngredient
        ? 'SELECT ingredient_id FROM ingredient WHERE ingredient_code = $1 AND deleted_at IS NULL'
        : 'SELECT semi_product_id FROM semi_product WHERE semi_product_code = $1 AND deleted_at IS NULL';
      const code = isIngredient ? detail.ingredientCode : detail.semiProductCode;
      const { rows } = await client.query(query, [code]);
      if (!rows.length) {
        throw new AppError(`Không tìm thấy thành phần công thức '${code}'.`, 400, 'invalidRecipeComponent');
      }
      resolvedDetails.push({
        ...detail,
        ingredientId: isIngredient ? rows[0].ingredientId : null,
        semiProductId: isIngredient ? null : rows[0].semiProductId,
      });
    }
    return resolvedDetails;
  };

  create = async (productData, client = db) => {
    const query = `
      INSERT INTO product (
        product_code, product_name, category_id, price, output_vat_rate,
        product_type, image_url, volume, unit, processing_status
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      RETURNING *;
    `;
    const { rows } = await client.query(query, [
      productData.code,
      productData.name,
      productData.categoryId || null,
      productData.price,
      productData.outputVatRate,
      productData.type,
      productData.imageUrl || null,
      productData.volume || null,
      productData.unit,
      productData.processingStatus,
    ]);
    return rows[0];
  };

  createSizes = async (productId, sizes = [], client = db) => {
    if (!sizes.length) return [];
    const inserted = [];
    for (const size of sizes) {
      const query = `
        INSERT INTO product_size (product_id, size_name, size_code, extra_price, ingredient_percentage)
        VALUES ($1, $2, $3, $4, $5)
        RETURNING *;
      `;
      const { rows } = await client.query(query, [
        productId,
        size.name,
        size.sizeCode,
        size.extraPrice,
        size.ingredientPercentage,
      ]);
      inserted.push(rows[0]);
    }
    return inserted;
  };

  createOrUpdateRecipe = async (productId, recipeCode, recipeData, client = db) => {
    const upsertRecipeQuery = `
      INSERT INTO recipe (recipe_code, target_type, product_id, note)
      VALUES ($1, 'PRODUCT', $2, $3)
      ON CONFLICT (product_id) 
      DO UPDATE SET note = EXCLUDED.note, updated_at = CURRENT_TIMESTAMP
      RETURNING *;
    `;
    const { rows: recipeRows } = await client.query(upsertRecipeQuery, [
      recipeCode,
      productId,
      recipeData.note || null,
    ]);
    const recipe = recipeRows[0];

    await client.query('DELETE FROM recipe_detail WHERE recipe_id = $1', [recipe.recipeId]);

    const insertedDetails = [];
    for (const detail of recipeData.details) {
      const detailQuery = `
        INSERT INTO recipe_detail (
          recipe_id, component_type, ingredient_id, component_semi_product_id,
          quantity, loss_percentage, is_optional
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        RETURNING *;
      `;
      const { rows: detailRows } = await client.query(detailQuery, [
        recipe.recipeId,
        detail.componentType,
        detail.ingredientId || null,
        detail.semiProductId || null,
        detail.quantity,
        detail.lossPercentage,
        detail.isOptional,
      ]);
      insertedDetails.push(detailRows[0]);
    }

    return { ...recipe, details: insertedDetails };
  };

  syncAllowedToppings = async (productId, toppingIds = [], client = db) => {
    await client.query('DELETE FROM product_allowed_topping WHERE product_id = $1', [productId]);
    if (!toppingIds.length) return;
    for (const toppingId of toppingIds) {
      await client.query(
        'INSERT INTO product_allowed_topping (product_id, topping_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
        [productId, toppingId]
      );
    }
  };

  syncBranchPrices = async (productId, branchPrices = [], client = db) => {
    await client.query('DELETE FROM branch_product_price WHERE product_id = $1', [productId]);
    if (!branchPrices.length) return;
    for (const bp of branchPrices) {
      await client.query(
        `INSERT INTO branch_product_price (branch_id, product_id, custom_price)
         VALUES ($1, $2, $3)`,
        [bp.branchId, productId, bp.customPrice]
      );
    }
  };

  findAll = async (client = db) => {
    const query = `
      SELECT 
        p.*,
        c.category_code, c.category_name
      FROM product p
      LEFT JOIN category c ON p.category_id = c.category_id
      WHERE p.deleted_at IS NULL
      ORDER BY p.product_id DESC;
    `;
    const { rows } = await client.query(query);
    return rows.map(r => new Product(r));
  };

  findByCode = async (code, client = db) => {
    const productQuery = `
      SELECT 
        p.*,
        c.category_code, c.category_name
      FROM product p
      LEFT JOIN category c ON p.category_id = c.category_id
      WHERE p.product_code = $1 AND p.deleted_at IS NULL
      LIMIT 1;
    `;
    const { rows: productRows } = await client.query(productQuery, [code]);
    if (!productRows.length) return null;

    const productRaw = productRows[0];

    const sizeQuery = `
      SELECT * FROM product_size 
      WHERE product_id = $1 AND deleted_at IS NULL 
      ORDER BY size_id ASC;
    `;
    const { rows: sizeRows } = await client.query(sizeQuery, [productRaw.productId]);

    const recipeQuery = `
      SELECT * FROM recipe 
      WHERE product_id = $1 AND deleted_at IS NULL 
      LIMIT 1;
    `;
    const { rows: recipeRows } = await client.query(recipeQuery, [productRaw.productId]);

    let recipe = null;
    if (recipeRows.length > 0) {
      const currentRecipe = recipeRows[0];
      const detailQuery = `
        SELECT 
          rd.*,
          i.ingredient_code, i.ingredient_name,
          sp.semi_product_code, sp.semi_product_name
        FROM recipe_detail rd
        LEFT JOIN ingredient i ON rd.ingredient_id = i.ingredient_id
        LEFT JOIN semi_product sp ON rd.component_semi_product_id = sp.semi_product_id
        WHERE rd.recipe_id = $1
        ORDER BY rd.recipe_detail_id ASC;
      `;
      const { rows: detailRows } = await client.query(detailQuery, [currentRecipe.recipeId]);
      recipe = { ...currentRecipe, details: detailRows };
    }

    const allowedToppings = await this.#toppingRepository.findAllowedByProductId(productRaw.productId, client);

    const branchPriceQuery = `
      SELECT 
        bpp.*,
        b.branch_code, b.branch_name
      FROM branch_product_price bpp
      JOIN branch b ON bpp.branch_id = b.branch_id
      WHERE bpp.product_id = $1 AND b.deleted_at IS NULL
      ORDER BY bpp.branch_id ASC;
    `;
    const { rows: branchPriceRows } = await client.query(branchPriceQuery, [productRaw.productId]);

    return new Product({
      ...productRaw,
      sizes: sizeRows,
      recipe,
      allowedToppings,
      branchPrices: branchPriceRows,
    });
  };




  update = async (code, updateData, client = db) => {
    const query = `
      UPDATE product
      SET 
        product_name = COALESCE($1, product_name),
        category_id = CASE WHEN $2 THEN $3 ELSE category_id END,
        price = COALESCE($4, price),
        output_vat_rate = COALESCE($5, output_vat_rate),
        product_type = COALESCE($6, product_type),
        image_url = COALESCE($7, image_url),
        volume = COALESCE($8, volume),
        unit = COALESCE($9, unit),
        processing_status = COALESCE($10, processing_status),
        updated_at = CURRENT_TIMESTAMP
      WHERE product_code = $11 AND deleted_at IS NULL
      RETURNING *;
    `;
    const { rows } = await client.query(query, [
      updateData.name ?? null,
      updateData.hasCategoryId ?? false,
      updateData.categoryId ?? null,
      updateData.price ?? null,
      updateData.outputVatRate ?? null,
      updateData.type ?? null,
      updateData.imageUrl ?? null,
      updateData.volume ?? null,
      updateData.unit ?? null,
      updateData.processingStatus ?? null,
      code,
    ]);
    if (!rows.length) return null;
    return rows[0];
  };

  deleteByCode = async (code, client = db) => {
    const query = `
      UPDATE product 
      SET deleted_at = CURRENT_TIMESTAMP 
      WHERE product_code = $1 AND deleted_at IS NULL;
    `;
    const { rowCount } = await client.query(query, [code]);
    return rowCount >= 1;
  };

}