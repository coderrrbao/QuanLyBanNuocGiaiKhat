import { randomUUID } from 'node:crypto';
import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { DATABASE } from '../../database/database.module.js';
import type {
  DatabaseClient,
  TransactionalDatabaseClient,
} from '../../database/database.types.js';
import type {
  CreateOrderDto,
  CreateOrderItemDto,
} from './dto/create-order.dto.js';

type ProductRow = {
  productId: number;
  productCode: string;
  productName: string;
  categoryId: number | null;
  productType: string;
  unit: string;
  unitPrice: string | number;
};

type SizeRow = {
  sizeId: number;
  productId: number;
  sizeName: string;
  extraPrice: string | number;
  ingredientPercentage: number;
};

type RecipeRow = {
  productId: number;
  recipeId: number;
  recipeDetailId: number | null;
  componentType: 'INGREDIENT' | 'semiProduct' | null;
  ingredientId: number | null;
  ingredientName: string | null;
  ingredientUnit: string | null;
  semiProductId: number | null;
  semiProductName: string | null;
  semiProductUnit: string | null;
  quantity: string | number | null;
  lossPercentage: string | number | null;
  isOptional: boolean | null;
};

type ToppingRow = {
  toppingId: number;
  productId: number;
  toppingName: string;
  price: string | number;
  itemType: 'INGREDIENT' | 'semiProduct';
  ingredientId: number | null;
  ingredientName: string | null;
  ingredientUnit: string | null;
  semiProductId: number | null;
  semiProductName: string | null;
  semiProductUnit: string | null;
  standardQuantity: string | number;
};

type StockRequirement = {
  type: 'PRODUCT' | 'INGREDIENT' | 'semiProduct';
  itemId: number;
  itemName: string;
  unit: string;
  quantity: number;
};

type InventoryDeduction = {
  counterId: number | null;
  semiProductBatchId: number | null;
  quantity: number;
};

type CustomerRow = {
  customerId: number;
  customerCode: string;
  fullName: string | null;
  phoneNumber: string;
  tierName: string | null;
  discountPercentage: number | string;
};

type VoucherRow = {
  promotionId: number;
  promotionCode: string;
  promotionName: string;
  voucherCode: string;
  discountPercentage: number | string;
  categoryId: number | null;
  productId: number | null;
};

const unique = (values: number[]) => [...new Set(values)];
const roundMoney = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;
const roundStockQuantityUp = (value: number) =>
  Math.ceil((value - 1e-8) * 100) / 100;

@Injectable()
export class InvoiceOrderWorkflow {
  constructor(
    @Inject(DATABASE) protected readonly database: TransactionalDatabaseClient,
  ) {}

  createOrder(input: CreateOrderDto) {
    return this.database.transaction((database) => this.createInTransaction(database, input));
  }

  private async createInTransaction(database: DatabaseClient, input: CreateOrderDto) {
    const branchResult = await database.query(
      `SELECT branch_name AS "branchName"
         FROM branch
        WHERE branch_id = $1 AND is_active = TRUE AND deleted_at IS NULL`,
      [input.branchId],
    );
    const branch = branchResult.rows[0] as { branchName: string } | undefined;
    if (!branch) throw new BadRequestException('Chi nhánh không tồn tại hoặc đang ngừng hoạt động.');

    const employeeResult = await database.query(
      `SELECT employee_code AS "employeeCode", full_name AS "employeeName"
         FROM employee
        WHERE employee_id = $1
          AND deleted_at IS NULL
          AND (branch_id = $2 OR branch_id IS NULL)`,
      [input.employeeId, input.branchId],
    );
    const employee = employeeResult.rows[0] as {
      employeeCode: string;
      employeeName: string;
    } | undefined;
    if (!employee) throw new BadRequestException('Nhân viên không thuộc chi nhánh này hoặc không tồn tại.');

    const shiftResult = await database.query(
      `SELECT shift_id
         FROM work_shift
        WHERE shift_id = $1
          AND branch_id = $2
          AND shift_status = 'open'
          AND (employee_id = $3 OR employee_id IS NULL)
        FOR UPDATE`,
      [input.shiftId, input.branchId, input.employeeId],
    );
    if (shiftResult.rows.length === 0) {
      throw new BadRequestException('Ca làm việc không tồn tại, đã đóng hoặc không thuộc nhân viên/chi nhánh này.');
    }

    const customer = input.customerId === undefined
      ? undefined
      : await this.getCustomer(database, input.customerId);
    if (input.voucherCode && !customer) {
      throw new BadRequestException('Cần chọn khách hàng để sử dụng voucher.');
    }
    const voucher = input.voucherCode
      ? await this.getVoucher(database, input.voucherCode, input.branchId)
      : undefined;

    const productIds = unique(input.items.map((item) => item.productId));
    const productResult = await database.query(
      `SELECT product.product_id AS "productId",
              product.product_code AS "productCode",
              product.product_name AS "productName",
      product.category_id AS "categoryId",
              product.product_type AS "productType",
              product.unit,
              COALESCE(branch_price.custom_price, product.price) AS "unitPrice"
         FROM product
         LEFT JOIN branch_product_price branch_price
           ON branch_price.product_id = product.product_id
          AND branch_price.branch_id = $1
        WHERE product.product_id = ANY($2::int[])
          AND product.deleted_at IS NULL
          AND product.processing_status = 'active'`,
      [input.branchId, productIds],
    );
    const products = productResult.rows as ProductRow[];
    const productById = new Map(products.map((product) => [product.productId, product]));
    if (products.length !== productIds.length) {
      throw new BadRequestException('Có sản phẩm không tồn tại hoặc đang ngừng kinh doanh.');
    }

    const sizeIds = unique(input.items.flatMap((item) => item.sizeId === undefined ? [] : [item.sizeId]));
    const sizeResult = sizeIds.length === 0
      ? { rows: [] }
      : await database.query(
        `SELECT size_id AS "sizeId",
                product_id AS "productId",
                size_name AS "sizeName",
                extra_price AS "extraPrice",
                ingredient_percentage AS "ingredientPercentage"
           FROM product_size
          WHERE size_id = ANY($1::int[]) AND deleted_at IS NULL`,
        [sizeIds],
      );
    const sizes = sizeResult.rows as SizeRow[];
    const sizeById = new Map(sizes.map((size) => [size.sizeId, size]));
    if (sizes.length !== sizeIds.length
      || input.items.some((item) => item.sizeId !== undefined
        && sizeById.get(item.sizeId)?.productId !== item.productId)) {
      throw new BadRequestException('Kích cỡ không tồn tại hoặc không thuộc sản phẩm đã chọn.');
    }

    const processedProductIds = products
      .filter((product) => product.productType === 'processed')
      .map((product) => product.productId);
    const recipeResult = processedProductIds.length === 0
      ? { rows: [] }
      : await database.query(
        `SELECT recipe.product_id AS "productId",
                recipe.recipe_id AS "recipeId",
                detail.recipe_detail_id AS "recipeDetailId",
                detail.component_type AS "componentType",
                detail.ingredient_id AS "ingredientId",
                ingredient.ingredient_name AS "ingredientName",
                ingredient.unit AS "ingredientUnit",
                detail.component_semi_product_id AS "semiProductId",
                semi_product.semi_product_name AS "semiProductName",
                semi_product.output_unit AS "semiProductUnit",
                detail.quantity,
                detail.loss_percentage AS "lossPercentage",
                detail.is_optional AS "isOptional"
           FROM recipe
           LEFT JOIN recipe_detail detail ON detail.recipe_id = recipe.recipe_id
           LEFT JOIN ingredient ON ingredient.ingredient_id = detail.ingredient_id
           LEFT JOIN semi_product
             ON semi_product.semi_product_id = detail.component_semi_product_id
          WHERE recipe.target_type = 'PRODUCT'
            AND recipe.product_id = ANY($1::int[])
            AND recipe.is_active = TRUE
            AND recipe.deleted_at IS NULL`,
        [processedProductIds],
      );
    const recipeRows = recipeResult.rows as RecipeRow[];
    const recipeByProduct = new Map<number, RecipeRow[]>();
    for (const recipe of recipeRows) {
      const rows = recipeByProduct.get(recipe.productId) ?? [];
      rows.push(recipe);
      recipeByProduct.set(recipe.productId, rows);
    }
    for (const productId of processedProductIds) {
      const rows = recipeByProduct.get(productId);
      if (!rows || rows.every((row) => row.recipeDetailId === null)) {
        throw new BadRequestException(
          `Sản phẩm "${productById.get(productId)?.productName}" chưa có công thức nguyên liệu hoạt động.`,
        );
      }
    }

    const toppingIds = unique(input.items.flatMap((item) =>
      (item.toppings ?? []).map((topping) => topping.toppingId),
    ));
    const toppingResult = toppingIds.length === 0
      ? { rows: [] }
      : await database.query(
        `SELECT topping.topping_id AS "toppingId",
                allowed.product_id AS "productId",
                topping.topping_name AS "toppingName",
                topping.price,
                topping.item_type AS "itemType",
                topping.ingredient_id AS "ingredientId",
                ingredient.ingredient_name AS "ingredientName",
                ingredient.unit AS "ingredientUnit",
                topping.semi_product_id AS "semiProductId",
                semi_product.semi_product_name AS "semiProductName",
                semi_product.output_unit AS "semiProductUnit",
                topping.standard_quantity AS "standardQuantity"
           FROM topping
           JOIN product_allowed_topping allowed ON allowed.topping_id = topping.topping_id
           LEFT JOIN ingredient ON ingredient.ingredient_id = topping.ingredient_id
           LEFT JOIN semi_product ON semi_product.semi_product_id = topping.semi_product_id
          WHERE topping.topping_id = ANY($1::int[])
            AND topping.is_active = TRUE
            AND topping.deleted_at IS NULL`,
        [toppingIds],
      );
    const toppings = toppingResult.rows as ToppingRow[];
    const toppingByProductAndId = new Map(
      toppings.map((topping) => [`${topping.productId}:${topping.toppingId}`, topping]),
    );

    const requirements = new Map<string, StockRequirement>();
    const addRequirement = (requirement: Omit<StockRequirement, 'quantity'>, quantity: number) => {
      const key = `${requirement.type}:${requirement.itemId}`;
      const current = requirements.get(key);
      if (current) current.quantity += quantity;
      else requirements.set(key, { ...requirement, quantity });
    };

    for (const item of input.items) {
      const product = productById.get(item.productId)!;
      const size = item.sizeId === undefined ? undefined : sizeById.get(item.sizeId);
      const sizeFactor = (size?.ingredientPercentage ?? 100) / 100;

      if (product.productType === 'packaged') {
        addRequirement({
          type: 'PRODUCT',
          itemId: product.productId,
          itemName: product.productName,
          unit: product.unit,
        }, item.quantity);
      } else {
        for (const recipe of recipeByProduct.get(product.productId) ?? []) {
          if (recipe.recipeDetailId === null || recipe.isOptional) continue;
          const amount = Number(recipe.quantity) * sizeFactor * item.quantity
            * (1 + Number(recipe.lossPercentage ?? 0) / 100);
          if (recipe.componentType === 'INGREDIENT' && recipe.ingredientId !== null) {
            addRequirement({
              type: 'INGREDIENT',
              itemId: recipe.ingredientId,
              itemName: recipe.ingredientName ?? 'Nguyên liệu',
              unit: recipe.ingredientUnit ?? '',
            }, amount);
          } else if (recipe.componentType === 'semiProduct' && recipe.semiProductId !== null) {
            addRequirement({
              type: 'semiProduct',
              itemId: recipe.semiProductId,
              itemName: recipe.semiProductName ?? 'Bán thành phẩm',
              unit: recipe.semiProductUnit ?? '',
            }, amount);
          }
        }
      }

      for (const toppingRequest of item.toppings ?? []) {
        const topping = toppingByProductAndId.get(`${item.productId}:${toppingRequest.toppingId}`);
        if (!topping) {
          throw new BadRequestException(
            `Topping ${toppingRequest.toppingId} không tồn tại, không hoạt động hoặc không áp dụng cho sản phẩm "${product.productName}".`,
          );
        }
        const toppingQuantity = toppingRequest.quantity * item.quantity;
        if (topping.itemType === 'INGREDIENT' && topping.ingredientId !== null) {
          addRequirement({
            type: 'INGREDIENT',
            itemId: topping.ingredientId,
            itemName: topping.ingredientName ?? topping.toppingName,
            unit: topping.ingredientUnit ?? '',
          }, Number(topping.standardQuantity) * toppingQuantity);
        } else if (topping.itemType === 'semiProduct' && topping.semiProductId !== null) {
          addRequirement({
            type: 'semiProduct',
            itemId: topping.semiProductId,
            itemName: topping.semiProductName ?? topping.toppingName,
            unit: topping.semiProductUnit ?? '',
          }, Number(topping.standardQuantity) * toppingQuantity);
        }
      }
    }

    const unitPriceByLine: Array<{ unitPrice: number; extraPrice: number }> = [];
    const lineAmountByProduct = new Map<number, number>();
    let totalAmount = 0;
    for (const item of input.items) {
      const product = productById.get(item.productId)!;
      const size = item.sizeId === undefined ? undefined : sizeById.get(item.sizeId);
      const unitPrice = Number(product.unitPrice);
      const extraPrice = Number(size?.extraPrice ?? 0);
      unitPriceByLine.push({ unitPrice, extraPrice });
      let lineAmount = (unitPrice + extraPrice) * item.quantity;
      for (const toppingRequest of item.toppings ?? []) {
        const topping = toppingByProductAndId.get(`${item.productId}:${toppingRequest.toppingId}`)!;
        lineAmount += Number(topping.price) * toppingRequest.quantity * item.quantity;
      }
      totalAmount += lineAmount;
      lineAmountByProduct.set(
        item.productId,
        (lineAmountByProduct.get(item.productId) ?? 0) + lineAmount,
      );
    }
    totalAmount = roundMoney(totalAmount);
    const memberDiscount = customer
      ? roundMoney(totalAmount * Number(customer.discountPercentage) / 100)
      : 0;
    const voucherEligibleAmount = voucher
      ? [...lineAmountByProduct.entries()].reduce((sum, [productId, amount]) => {
        const product = productById.get(productId)!;
        const matchesProduct = voucher.productId === null || voucher.productId === productId;
        const matchesCategory = voucher.categoryId === null || voucher.categoryId === product.categoryId;
        return matchesProduct && matchesCategory ? sum + amount : sum;
      }, 0)
      : 0;
    if (voucher && voucherEligibleAmount <= 0) {
      throw new BadRequestException('Voucher không áp dụng cho sản phẩm trong đơn hàng.');
    }
    const voucherDiscount = voucher
      ? roundMoney(voucherEligibleAmount * Number(voucher.discountPercentage) / 100)
      : 0;
    const useVoucher = voucherDiscount > memberDiscount;
    const discountAmount = roundMoney(Math.min(totalAmount, Math.max(memberDiscount, voucherDiscount)));
    const finalAmount = roundMoney(totalAmount - discountAmount);
    if (input.paymentMethod === 'CASH' && input.cashReceived < finalAmount) {
      throw new BadRequestException('Tiền khách đưa chưa đủ thanh toán hóa đơn.');
    }

    for (const requirement of requirements.values()) {
      requirement.quantity = roundStockQuantityUp(requirement.quantity);
    }
    const orderedRequirements = [...requirements.values()]
      .sort((left, right) => left.type.localeCompare(right.type) || left.itemId - right.itemId);
    const inventoryDeductions: InventoryDeduction[] = [];
    for (const requirement of orderedRequirements) {
      if (requirement.type === 'semiProduct') {
        inventoryDeductions.push(
          ...await this.deductSemiProductStock(database, input.branchId, requirement),
        );
      } else {
        inventoryDeductions.push(
          ...await this.deductCounterStock(database, input.branchId, requirement),
        );
      }
    }

    const invoiceCode = `HD-${new Date().toISOString().replace(/\D/g, '').slice(0, 14)}-${randomUUID().slice(0, 8).toUpperCase()}`;
    const cashReceived = input.paymentMethod === 'CASH' ? input.cashReceived : 0;
    const changeAmount = roundMoney(Math.max(cashReceived - finalAmount, 0));
    const invoiceResult = await database.query(
      `INSERT INTO invoice (
         invoice_code, branch_id, shift_id, employee_id, customer_id, promotion_id,
         branch_name_snapshot, employee_code_snapshot, employee_name_snapshot,
         customer_code_snapshot, customer_name_snapshot, customer_phone_snapshot,
         customer_tier_name_snapshot, promotion_code_snapshot, promotion_name_snapshot,
         applied_discount_source, total_amount, discount_amount, payment_method,
         cash_received, change_amount, inventory_deduction_recorded_at, processing_status, note
       )
       SELECT $1, branch.branch_id, $2, employee.employee_id, customer.customer_id,
              promotion.promotion_id,
              branch.branch_name, employee.employee_code, employee.full_name,
              customer.customer_code, customer.full_name, customer.phone_number,
              tier.tier_name, promotion.promotion_code, promotion.promotion_name,
              $3, $4, $5, $6, $7, $8, CURRENT_TIMESTAMP, 'paid', $9
         FROM branch
         JOIN employee ON employee.employee_id = $10
         LEFT JOIN customer ON customer.customer_id = $11
         LEFT JOIN membership_tier tier ON tier.tier_id = customer.tier_id
         LEFT JOIN promotion ON promotion.promotion_id = $12
        WHERE branch.branch_id = $13
       RETURNING invoice_id AS "invoiceId",
                 invoice_code AS "invoiceCode",
                 branch_id AS "branchId",
                 shift_id AS "shiftId",
                 employee_id AS "employeeId",
                 customer_id AS "customerId",
                 total_amount AS "totalAmount",
                 discount_amount AS "discountAmount",
                 final_amount AS "finalAmount",
                 payment_method AS "paymentMethod",
                 cash_received AS "cashReceived",
                 change_amount AS "changeAmount",
                 processing_status AS "processingStatus",
                 created_at AS "createdAt"`,
      [
        invoiceCode,
        input.shiftId,
        discountAmount === 0 ? 'NONE' : useVoucher ? 'promotionVoucher' : 'customerTier',
        totalAmount,
        discountAmount,
        input.paymentMethod,
        cashReceived,
        changeAmount,
        input.note ?? null,
        input.employeeId,
        input.customerId ?? null,
        useVoucher ? voucher?.promotionId ?? null : null,
        input.branchId,
      ],
    );
    const invoice = invoiceResult.rows[0];
    if (!invoice) throw new BadRequestException('Không thể tạo hóa đơn cho đơn hàng.');

    for (const deduction of inventoryDeductions) {
      await database.query(
        `INSERT INTO invoice_inventory_deduction (
           invoice_id, counter_id, semi_product_batch_id, quantity
         ) VALUES ($1, $2, $3, $4)`,
        [
          invoice.invoiceId,
          deduction.counterId,
          deduction.semiProductBatchId,
          deduction.quantity,
        ],
      );
    }

    const details = [];
    for (const [index, item] of input.items.entries()) {
      details.push(await this.insertInvoiceDetail(
        database,
        invoice.invoiceId as number,
        item,
        productById.get(item.productId)!,
        item.sizeId === undefined ? undefined : sizeById.get(item.sizeId),
        unitPriceByLine[index],
        toppingByProductAndId,
      ));
    }

    if (input.customerId !== undefined) {
      await database.query(
        `UPDATE customer
            SET total_spent = total_spent + $1
          WHERE customer_id = $2`,
        [finalAmount, input.customerId],
      );
    }

    await database.query(
      `UPDATE work_shift
          SET total_cash_sales = COALESCE(total_cash_sales, 0) + $1
        WHERE shift_id = $2`,
      [finalAmount, input.shiftId],
    );

    return { ...invoice, items: details };
  }

  private async getCustomer(database: DatabaseClient, customerId: number): Promise<CustomerRow> {
    const result = await database.query<CustomerRow>(
      `SELECT customer.customer_id AS "customerId",
              customer.customer_code AS "customerCode",
              customer.full_name AS "fullName",
              customer.phone_number AS "phoneNumber",
              tier.tier_name AS "tierName",
              COALESCE(tier.discount_percentage, 0) AS "discountPercentage"
         FROM customer
         LEFT JOIN membership_tier tier ON tier.tier_id = customer.tier_id
        WHERE customer.customer_id = $1 AND customer.deleted_at IS NULL`,
      [customerId],
    );
    if (result.rows.length === 0) throw new BadRequestException('Khách hàng không tồn tại.');
    return result.rows[0];
  }

  private async getVoucher(
    database: DatabaseClient,
    voucherCode: string,
    branchId: number,
  ): Promise<VoucherRow> {
    const result = await database.query<VoucherRow>(
      `SELECT promotion_id AS "promotionId",
              promotion_code AS "promotionCode",
              promotion_name AS "promotionName",
              voucher_code AS "voucherCode",
              discount_percentage AS "discountPercentage",
              category_id AS "categoryId",
              product_id AS "productId"
         FROM promotion
        WHERE UPPER(voucher_code) = UPPER($1)
          AND promotion_type = 'VOUCHER'
          AND deleted_at IS NULL
          AND CURRENT_DATE BETWEEN start_date AND end_date
          AND (branch_id IS NULL OR branch_id = $2)
        LIMIT 1`,
      [voucherCode, branchId],
    );
    const voucher = result.rows[0];
    if (!voucher) throw new BadRequestException('Voucher không hợp lệ hoặc không áp dụng tại chi nhánh này.');
    return voucher;
  }

  private async deductCounterStock(
    database: DatabaseClient,
    branchId: number,
    requirement: StockRequirement,
  ): Promise<InventoryDeduction[]> {
    const result = await database.query(
      `SELECT counter_id AS "counterId", remaining_quantity AS "remainingQuantity"
         FROM counter_inventory
        WHERE branch_id = $1
          AND item_type = $2
          AND CASE
                WHEN $2 = 'PRODUCT' THEN product_id = $3
                ELSE ingredient_id = $3
              END
          AND status = 'ACTIVE'
          AND remaining_quantity > 0
          AND expiry_date >= CURRENT_DATE
        ORDER BY expiry_date, counter_id
        FOR UPDATE`,
      [branchId, requirement.type, requirement.itemId],
    );
    const available = result.rows.reduce(
      (sum, row) => sum + Number(row.remainingQuantity),
      0,
    );
    if (available + 1e-8 < requirement.quantity) {
      throw this.insufficientStockException(branchId, requirement, available);
    }

    let remaining = requirement.quantity;
    const deductions: InventoryDeduction[] = [];
    for (const row of result.rows) {
      if (remaining <= 1e-8) break;
      const currentQuantity = Number(row.remainingQuantity);
      const deducted = Math.min(currentQuantity, remaining);
      const newQuantity = Math.max(currentQuantity - deducted, 0);
      await database.query(
        `UPDATE counter_inventory
            SET remaining_quantity = $1, status = $2
          WHERE counter_id = $3`,
        [newQuantity, newQuantity <= 1e-8 ? 'DEPLETED' : 'ACTIVE', row.counterId],
      );
      deductions.push({
        counterId: Number(row.counterId),
        semiProductBatchId: null,
        quantity: deducted,
      });
      remaining -= deducted;
    }
    return deductions;
  }

  private async deductSemiProductStock(
    database: DatabaseClient,
    branchId: number,
    requirement: StockRequirement,
  ): Promise<InventoryDeduction[]> {
    const result = await database.query(
      `SELECT batch_id AS "batchId", remaining_quantity AS "remainingQuantity"
         FROM semi_product_batch
        WHERE branch_id = $1
          AND semi_product_id = $2
          AND status = 'ACTIVE'
          AND remaining_quantity > 0
          AND expires_at > CURRENT_TIMESTAMP
        ORDER BY expires_at, batch_id
        FOR UPDATE`,
      [branchId, requirement.itemId],
    );
    const available = result.rows.reduce(
      (sum, row) => sum + Number(row.remainingQuantity),
      0,
    );
    if (available + 1e-8 < requirement.quantity) {
      throw this.insufficientStockException(branchId, requirement, available);
    }

    let remaining = requirement.quantity;
    const deductions: InventoryDeduction[] = [];
    for (const row of result.rows) {
      if (remaining <= 1e-8) break;
      const currentQuantity = Number(row.remainingQuantity);
      const deducted = Math.min(currentQuantity, remaining);
      const newQuantity = Math.max(currentQuantity - deducted, 0);
      await database.query(
        `UPDATE semi_product_batch
            SET remaining_quantity = $1, status = $2
          WHERE batch_id = $3`,
        [newQuantity, newQuantity <= 1e-8 ? 'DEPLETED' : 'ACTIVE', row.batchId],
      );
      deductions.push({
        counterId: null,
        semiProductBatchId: Number(row.batchId),
        quantity: deducted,
      });
      remaining -= deducted;
    }
    return deductions;
  }

  private insufficientStockException(
    branchId: number,
    requirement: StockRequirement,
    available: number,
  ) {
    const unit = requirement.unit ? ` ${requirement.unit}` : '';
    return new BadRequestException(
      `Không đủ hàng "${requirement.itemName}" tại quầy chi nhánh ${branchId}: còn ${roundMoney(available)}${unit}, cần ${roundMoney(requirement.quantity)}${unit}.`,
    );
  }

  private async insertInvoiceDetail(
    database: DatabaseClient,
    invoiceId: number,
    item: CreateOrderItemDto,
    product: ProductRow,
    size: SizeRow | undefined,
    price: { unitPrice: number; extraPrice: number },
    toppings: Map<string, ToppingRow>,
  ) {
    const detailResult = await database.query(
      `INSERT INTO invoice_detail (
         invoice_id, product_id, product_code, product_name, size_id, size_name,
         ice_percentage, sugar_percentage, extra_price, unit_price, quantity, note
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
       RETURNING detail_id AS "detailId",
                 product_id AS "productId",
                 product_code AS "productCode",
                 product_name AS "productName",
                 size_id AS "sizeId",
                 size_name AS "sizeName",
                 ice_percentage AS "icePercentage",
                 sugar_percentage AS "sugarPercentage",
                 extra_price AS "extraPrice",
                 unit_price AS "unitPrice",
                 quantity,
                 subtotal,
                 note`,
      [
        invoiceId,
        product.productId,
        product.productCode,
        product.productName,
        size?.sizeId ?? null,
        size?.sizeName ?? 'Standard',
        item.icePercentage,
        item.sugarPercentage,
        price.extraPrice,
        price.unitPrice,
        item.quantity,
        item.note ?? null,
      ],
    );
    const detail = detailResult.rows[0];
    const savedToppings: Record<string, unknown>[] = [];
    for (const toppingRequest of item.toppings ?? []) {
      const topping = toppings.get(`${item.productId}:${toppingRequest.toppingId}`)!;
      const toppingResult = await database.query(
        `INSERT INTO invoice_detail_topping (
           detail_id, topping_id, topping_name_snapshot, quantity, unit_price
         ) VALUES ($1, $2, $3, $4, $5)
         RETURNING detail_topping_id AS "detailToppingId",
                   topping_id AS "toppingId",
                   topping_name_snapshot AS "toppingName",
                   quantity,
                   unit_price AS "unitPrice"`,
        [
          detail.detailId,
          topping.toppingId,
          topping.toppingName,
          toppingRequest.quantity,
          topping.price,
        ],
      );
      savedToppings.push(toppingResult.rows[0]);
    }
    return { ...detail, toppings: savedToppings };
  }
}
