import { randomUUID } from 'node:crypto';
import {
  BadRequestException,
  Inject,
  Injectable,
} from '@nestjs/common';
import { DATABASE } from '../../database/database.module.js';
import type {
  DatabaseClient,
  TransactionalDatabaseClient,
} from '../../database/database.types.js';
import { requireRow } from '../../database/repositories/repository.helpers.js';
import type {
  CreateSemiProductBatchDto,
  DisposeSemiProductBatchDto,
  SemiProductBatchQueryDto,
  UpdateSemiProductBatchDto,
  UpdateSemiProductBatchRemainingDto,
} from './semi-product-batch.dto.js';

type PosIdentity = { employeeId: number; branchId: number };
type BatchStatus = 'ACTIVE' | 'DEPLETED' | 'EXPIRED' | 'DISPOSED';

type RecipeRow = {
  semiProductId: number;
  semiProductCode: string;
  semiProductName: string;
  outputUnit: string;
  batchStandardOutput: number | string;
  shelfLifeHours: number | string;
  prepTimeMinutes: number;
  storageGuide: string | null;
  recipeId: number | null;
  recipeCode: string | null;
  recipeNote: string | null;
  recipeDetailId: number | null;
  componentType: 'INGREDIENT' | 'semiProduct' | null;
  ingredientId: number | null;
  componentSemiProductId: number | null;
  componentName: string | null;
  componentUnit: string | null;
  quantity: number | string | null;
  lossPercentage: number | string | null;
  isOptional: boolean | null;
};

type BatchRow = {
  batchId: number;
  batchCode: string;
  branchId: number;
  shiftId: number | null;
  semiProductId: number;
  semiProductName: string;
  outputUnit: string;
  cookedById: number | null;
  cookedByName: string | null;
  batchCount: number | string;
  actualProducedQuantity: number | string;
  remainingQuantity: number | string;
  cookedAt: string;
  expiresAt: string;
  totalCost: number | string;
  unitCost: number | string;
  status: BatchStatus;
  note: string | null;
  hasConsumptionLedger: boolean;
};

type Component = RecipeRow & { recipeDetailId: number };
type Allocation = {
  counterId?: number;
  sourceSemiBatchId?: number;
  quantity: number;
  unitCost: number;
};
type Deduction = { allocations: Allocation[]; totalCost: number };

const money = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;
const quantity = (value: number) => Math.ceil((value - 1e-8) * 100) / 100;

const recipeSelect = `
  SELECT sp.semi_product_id AS "semiProductId",
         sp.semi_product_code AS "semiProductCode",
         sp.semi_product_name AS "semiProductName",
         sp.output_unit AS "outputUnit",
         sp.batch_standard_output AS "batchStandardOutput",
         sp.shelf_life_hours AS "shelfLifeHours",
         sp.prep_time_minutes AS "prepTimeMinutes",
         sp.storage_guide AS "storageGuide",
         recipe.recipe_id AS "recipeId",
         recipe.recipe_code AS "recipeCode",
         recipe.note AS "recipeNote",
         detail.recipe_detail_id AS "recipeDetailId",
         detail.component_type AS "componentType",
         detail.ingredient_id AS "ingredientId",
         detail.component_semi_product_id AS "componentSemiProductId",
         COALESCE(ingredient.ingredient_name, component.semi_product_name) AS "componentName",
         COALESCE(ingredient.unit, component.output_unit) AS "componentUnit",
         detail.quantity,
         detail.loss_percentage AS "lossPercentage",
         detail.is_optional AS "isOptional"
    FROM semi_product sp
    LEFT JOIN recipe
      ON recipe.semi_product_id = sp.semi_product_id
     AND recipe.target_type = 'semiProduct'
     AND recipe.is_active = TRUE
     AND recipe.deleted_at IS NULL
    LEFT JOIN recipe_detail detail ON detail.recipe_id = recipe.recipe_id
    LEFT JOIN ingredient
      ON ingredient.ingredient_id = detail.ingredient_id
     AND ingredient.deleted_at IS NULL
    LEFT JOIN semi_product component
      ON component.semi_product_id = detail.component_semi_product_id
     AND component.deleted_at IS NULL
   WHERE sp.deleted_at IS NULL
     AND sp.is_active = TRUE`;

const batchSelect = `
  SELECT batch.batch_id AS "batchId",
         batch.batch_code AS "batchCode",
         batch.branch_id AS "branchId",
         batch.shift_id AS "shiftId",
         batch.semi_product_id AS "semiProductId",
         sp.semi_product_name AS "semiProductName",
         sp.output_unit AS "outputUnit",
         batch.cooked_by_id AS "cookedById",
         employee.full_name AS "cookedByName",
         batch.batch_count AS "batchCount",
         batch.actual_produced_quantity AS "actualProducedQuantity",
         batch.remaining_quantity AS "remainingQuantity",
         batch.cooked_at AS "cookedAt",
         batch.expires_at AS "expiresAt",
         batch.total_cost AS "totalCost",
         batch.unit_cost AS "unitCost",
         CASE
           WHEN batch.status = 'ACTIVE' AND batch.expires_at <= CURRENT_TIMESTAMP THEN 'EXPIRED'
           ELSE batch.status
         END AS status,
         batch.note,
         EXISTS (
           SELECT 1
             FROM semi_product_batch_consumption consumption
            WHERE consumption.batch_id = batch.batch_id
         ) AS "hasConsumptionLedger"
    FROM semi_product_batch batch
    JOIN semi_product sp ON sp.semi_product_id = batch.semi_product_id
    LEFT JOIN employee ON employee.employee_id = batch.cooked_by_id`;

@Injectable()
export class SemiProductBatch {
  batch_id!: number;
  batch_code!: string;
  branch_id!: number;
  shift_id!: number | null;
  semi_product_id!: number;
  cooked_by_id!: number | null;
  batch_count!: number | string;
  actual_produced_quantity!: number | string;
  remaining_quantity!: number | string;
  cooked_at!: Date | string;
  expires_at!: Date | string;
  total_cost!: number | string;
  unit_cost!: number | string;
  status!: BatchStatus;
  note!: string | null;
  created_at!: Date | string;
  updated_at!: Date | string;

  constructor(
    @Inject(DATABASE) private readonly database: TransactionalDatabaseClient,
  ) {}

  async findCatalog() {
    const result = await this.database.query<RecipeRow>(
      `${recipeSelect}
       ORDER BY sp.semi_product_name, detail.recipe_detail_id`,
    );
    const catalog = new Map<number, RecipeRow & { components: RecipeRow[] }>();
    for (const row of result.rows) {
      let product = catalog.get(row.semiProductId);
      if (!product) {
        product = { ...row, components: [] };
        catalog.set(row.semiProductId, product);
      }
      if (row.recipeDetailId !== null) product.components.push(row);
    }
    return [...catalog.values()].map(({ components, ...product }) => ({
      ...product,
      components: components.map((component) => ({
        recipeDetailId: component.recipeDetailId,
        componentType: component.componentType,
        ingredientId: component.ingredientId,
        componentSemiProductId: component.componentSemiProductId,
        componentName: component.componentName,
        componentUnit: component.componentUnit,
        quantity: component.quantity,
        lossPercentage: component.lossPercentage,
        isOptional: component.isOptional,
      })),
    }));
  }

  async findBatches(branchId: number, query: SemiProductBatchQueryDto) {
    const result = await this.database.query<BatchRow>(
      `${batchSelect}
       WHERE batch.branch_id = $1
         AND ($2::varchar IS NULL OR
              CASE
                WHEN batch.status = 'ACTIVE' AND batch.expires_at <= CURRENT_TIMESTAMP THEN 'EXPIRED'
                ELSE batch.status
              END = $2)
       ORDER BY batch.expires_at, batch.batch_id`,
      [branchId, query.status ?? null],
    );
    return result.rows;
  }

  getBatchById(batchId: number, branchId: number) {
    return this.getBatchDetails(this.database, batchId, branchId);
  }

  create(input: CreateSemiProductBatchDto, identity: PosIdentity) {
    return this.database.transaction(async (database) => {
      const shiftId = await this.lockOpenShift(database, identity);
      const recipeRows = await this.loadRecipe(database, input.semiProductId);
      const product = recipeRows[0];
      const produced = quantity(Number(product.batchStandardOutput) * input.batchCount);
      const inserted = await database.query<{ batchId: number }>(
        `INSERT INTO semi_product_batch (
           batch_code, branch_id, shift_id, semi_product_id, cooked_by_id,
           batch_count, actual_produced_quantity, remaining_quantity,
           cooked_at, expires_at, total_cost, status, note
         ) VALUES (
           $1, $2, $3, $4, $5, $6, $7, $7, CURRENT_TIMESTAMP,
           CURRENT_TIMESTAMP + ($8::numeric * INTERVAL '1 hour'), 0, 'ACTIVE', $9
         )
         RETURNING batch_id AS "batchId"`,
        [
          `BTP-${identity.branchId}-${randomUUID().slice(0, 12).toUpperCase()}`,
          identity.branchId,
          shiftId,
          input.semiProductId,
          identity.employeeId,
          input.batchCount,
          produced,
          product.shelfLifeHours,
          input.note ?? null,
        ],
      );
      const batchId = requireRow(inserted.rows, 'Mẻ bán thành phẩm').batchId;
      const totalCost = await this.applyRecipe(
        database,
        batchId,
        identity.branchId,
        recipeRows,
        input.batchCount,
      );
      await database.query(
        'UPDATE semi_product_batch SET total_cost = $1 WHERE batch_id = $2',
        [money(totalCost), batchId],
      );
      return this.getBatchDetails(database, batchId, identity.branchId);
    });
  }

  update(batchId: number, input: UpdateSemiProductBatchDto, identity: PosIdentity) {
    return this.database.transaction(async (database) => {
      const shiftId = await this.lockOpenShift(database, identity);
      const batch = await this.getLockedBatch(database, batchId, identity.branchId);
      this.assertEditable(batch, shiftId, identity.employeeId);
      if (input.batchCount === undefined && input.note === undefined) {
        throw new BadRequestException('Cần cung cấp số mẻ hoặc ghi chú để cập nhật.');
      }

      const previousCount = Number(batch.batchCount);
      const nextCount = input.batchCount ?? previousCount;
      let totalCost = Number(batch.totalCost);
      if (nextCount !== previousCount) {
        const recipeRows = await this.loadRecipe(database, batch.semiProductId);
        await this.restoreConsumptions(database, batchId, identity.branchId, 'Điều chỉnh số lượng mẻ');
        const nextCost = await this.applyRecipe(
          database,
          batchId,
          identity.branchId,
          recipeRows,
          nextCount,
        );
        totalCost = nextCost;
        const output = quantity(Number(recipeRows[0].batchStandardOutput) * nextCount);
        await database.query(
          `UPDATE semi_product_batch
              SET batch_count = $1,
                  actual_produced_quantity = $2,
                  remaining_quantity = $2,
                  cooked_at = CURRENT_TIMESTAMP,
                  expires_at = CURRENT_TIMESTAMP + ($3::numeric * INTERVAL '1 hour'),
                  total_cost = $4,
                  note = COALESCE($5, note)
            WHERE batch_id = $6`,
          [nextCount, output, recipeRows[0].shelfLifeHours, money(totalCost), input.note ?? null, batchId],
        );
      } else if (input.note !== undefined) {
        await database.query(
          'UPDATE semi_product_batch SET note = $1 WHERE batch_id = $2',
          [input.note, batchId],
        );
      }
      return this.getBatchDetails(database, batchId, identity.branchId);
    });
  }

  updateRemaining(
    batchId: number,
    input: UpdateSemiProductBatchRemainingDto,
    identity: PosIdentity,
  ) {
    return this.database.transaction(async (database) => {
      await this.lockOpenShift(database, identity);
      const batch = await this.getLockedBatch(database, batchId, identity.branchId);
      this.assertActive(batch);
      if (input.remainingQuantity > Number(batch.remainingQuantity)) {
        throw new BadRequestException('Không thể tăng tồn BTP thủ công; số lượng mới phải nhỏ hơn hoặc bằng tồn hiện tại.');
      }
      const remaining = quantity(input.remainingQuantity);
      await database.query(
        `UPDATE semi_product_batch
            SET remaining_quantity = $1,
                status = CASE WHEN $1 = 0 THEN 'DEPLETED' ELSE 'ACTIVE' END,
                note = CASE
                  WHEN COALESCE(note, '') = '' THEN $2
                  ELSE LEFT(note || E'\\n' || $2, 500)
                END
          WHERE batch_id = $3`,
        [remaining, input.reason, batchId],
      );
      return this.getBatchDetails(database, batchId, identity.branchId);
    });
  }

  dispose(batchId: number, input: DisposeSemiProductBatchDto, identity: PosIdentity) {
    return this.database.transaction(async (database) => {
      const shiftId = await this.lockOpenShift(database, identity);
      const batch = await this.getLockedBatch(database, batchId, identity.branchId);
      if (!['ACTIVE', 'EXPIRED'].includes(batch.status) || Number(batch.remainingQuantity) <= 0) {
        throw new BadRequestException('Mẻ không còn lượng tồn để hủy hoặc ghi hao hụt.');
      }

      const isCancel = input.disposition === 'CANCEL';
      if (isCancel) {
        this.assertActive(batch);
        if (batch.shiftId !== shiftId || batch.cookedById !== identity.employeeId) {
          throw new BadRequestException('Chỉ người tạo mẻ mới được hủy mẻ trong ca đã tạo.');
        }
        if (Number(batch.remainingQuantity) !== Number(batch.actualProducedQuantity)) {
          throw new BadRequestException('Chỉ được hoàn nguyên nguyên liệu khi mẻ chưa được sử dụng.');
        }
        await this.restoreConsumptions(database, batchId, identity.branchId, input.reason);
      }

      const note = `${isCancel ? 'Hủy ghi nhầm' : 'Hao hụt'}: ${input.reason}`;
      await database.query(
        `UPDATE semi_product_batch
            SET remaining_quantity = 0, status = 'DISPOSED', note = $1
          WHERE batch_id = $2`,
        [note.slice(0, 500), batchId],
      );
      return this.getBatchDetails(database, batchId, identity.branchId);
    });
  }

  private async loadRecipe(database: DatabaseClient, semiProductId: number) {
    const result = await database.query<RecipeRow>(
      `${recipeSelect}
       AND sp.semi_product_id = $1
       ORDER BY detail.recipe_detail_id`,
      [semiProductId],
    );
    const rows = result.rows;
    if (rows.length === 0) {
      throw new BadRequestException('Bán thành phẩm không tồn tại hoặc đã ngừng hoạt động.');
    }
    if (rows[0].recipeId === null) {
      throw new BadRequestException(`"${rows[0].semiProductName}" chưa có công thức đang hoạt động.`);
    }
    const required = rows.filter((row) => row.recipeDetailId !== null && !row.isOptional);
    if (required.length === 0) {
      throw new BadRequestException(`"${rows[0].semiProductName}" chưa có thành phần bắt buộc trong công thức.`);
    }
    for (const row of required) {
      if (!row.componentName) {
        throw new BadRequestException('Công thức chứa thành phần không tồn tại hoặc đã bị xóa.');
      }
      if (row.componentType === 'semiProduct' && row.componentSemiProductId === semiProductId) {
        throw new BadRequestException('Công thức không thể dùng chính bán thành phẩm đó làm thành phần.');
      }
    }
    return rows;
  }

  private async applyRecipe(
    database: DatabaseClient,
    batchId: number,
    branchId: number,
    rows: RecipeRow[],
    batchCount: number,
  ) {
    let totalCost = 0;
    const components = rows
      .filter((component): component is Component =>
        component.recipeDetailId !== null && !component.isOptional,
      )
      .sort((left, right) => {
        const leftId = left.ingredientId ?? left.componentSemiProductId ?? 0;
        const rightId = right.ingredientId ?? right.componentSemiProductId ?? 0;
        return String(left.componentType).localeCompare(String(right.componentType)) || leftId - rightId;
      });
    for (const component of components) {
      const amount = quantity(
        Number(component.quantity)
          * batchCount
          * (1 + Number(component.lossPercentage ?? 0) / 100),
      );
      let deduction: Deduction;
      if (component.componentType === 'INGREDIENT' && component.ingredientId !== null) {
        deduction = await this.deductIngredient(database, branchId, component, amount);
      } else if (
        component.componentType === 'semiProduct'
        && component.componentSemiProductId !== null
      ) {
        deduction = await this.deductSemiProduct(database, branchId, component, amount);
      } else {
        throw new BadRequestException('Thành phần công thức không hợp lệ.');
      }
      totalCost += deduction.totalCost;
      for (const allocation of deduction.allocations) {
        await database.query(
          `INSERT INTO semi_product_batch_consumption (
             batch_id, recipe_detail_id, component_type, ingredient_id,
             component_semi_product_id, component_name_snapshot, component_unit_snapshot,
             counter_id, source_semi_batch_id, quantity, unit_cost
           ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
          [
            batchId,
            component.recipeDetailId,
            component.componentType,
            component.ingredientId,
            component.componentSemiProductId,
            component.componentName,
            component.componentUnit ?? '',
            allocation.counterId ?? null,
            allocation.sourceSemiBatchId ?? null,
            allocation.quantity,
            allocation.unitCost,
          ],
        );
      }
    }
    return totalCost;
  }

  private async deductIngredient(
    database: DatabaseClient,
    branchId: number,
    component: RecipeRow,
    required: number,
  ): Promise<Deduction> {
    const result = await database.query<{
      counterId: number;
      remainingQuantity: number | string;
      unitCost: number | string;
    }>(
      `SELECT counter.counter_id AS "counterId",
              counter.remaining_quantity AS "remainingQuantity",
              batch.unit_cost AS "unitCost"
         FROM counter_inventory counter
         JOIN inventory_batch batch ON batch.batch_id = counter.source_batch_id
        WHERE counter.branch_id = $1
          AND counter.item_type = 'INGREDIENT'
          AND counter.ingredient_id = $2
          AND counter.status = 'ACTIVE'
          AND counter.remaining_quantity > 0
          AND counter.expiry_date >= CURRENT_DATE
        ORDER BY counter.expiry_date, counter.counter_id
        FOR UPDATE OF counter`,
      [branchId, component.ingredientId],
    );
    const allocations = result.rows.map((row) => ({
      counterId: row.counterId,
      quantity: Number(row.remainingQuantity),
      unitCost: Number(row.unitCost),
    }));
    this.assertAvailable(component, required, allocations);
    let remaining = required;
    let totalCost = 0;
    const consumedAllocations: Allocation[] = [];
    for (const allocation of allocations) {
      if (remaining <= 1e-8) break;
      const used = Math.min(remaining, allocation.quantity);
      await database.query(
        `UPDATE counter_inventory
            SET remaining_quantity = $1, status = $2
          WHERE counter_id = $3`,
        [allocation.quantity - used, allocation.quantity - used <= 1e-8 ? 'DEPLETED' : 'ACTIVE', allocation.counterId],
      );
      remaining -= used;
      totalCost += used * allocation.unitCost;
      consumedAllocations.push({
        counterId: allocation.counterId,
        quantity: used,
        unitCost: allocation.unitCost,
      });
    }
    return { allocations: consumedAllocations, totalCost };
  }

  private async deductSemiProduct(
    database: DatabaseClient,
    branchId: number,
    component: RecipeRow,
    required: number,
  ): Promise<Deduction> {
    const result = await database.query<{
      batchId: number;
      remainingQuantity: number | string;
      unitCost: number | string;
    }>(
      `SELECT batch_id AS "batchId",
              remaining_quantity AS "remainingQuantity",
              unit_cost AS "unitCost"
         FROM semi_product_batch
        WHERE branch_id = $1
          AND semi_product_id = $2
          AND status = 'ACTIVE'
          AND remaining_quantity > 0
          AND expires_at > CURRENT_TIMESTAMP
        ORDER BY expires_at, batch_id
        FOR UPDATE`,
      [branchId, component.componentSemiProductId],
    );
    const allocations = result.rows.map((row) => ({
      batchId: row.batchId,
      quantity: Number(row.remainingQuantity),
      unitCost: Number(row.unitCost),
    }));
    this.assertAvailable(component, required, allocations);
    let remaining = required;
    let totalCost = 0;
    const consumedAllocations: Allocation[] = [];
    for (const allocation of allocations) {
      if (remaining <= 1e-8) break;
      const used = Math.min(remaining, allocation.quantity);
      await database.query(
        `UPDATE semi_product_batch
            SET remaining_quantity = $1, status = $2
          WHERE batch_id = $3`,
        [allocation.quantity - used, allocation.quantity - used <= 1e-8 ? 'DEPLETED' : 'ACTIVE', allocation.batchId],
      );
      remaining -= used;
      totalCost += used * allocation.unitCost;
      consumedAllocations.push({
        sourceSemiBatchId: allocation.batchId,
        quantity: used,
        unitCost: allocation.unitCost,
      });
    }
    return { allocations: consumedAllocations, totalCost };
  }

  private assertAvailable(
    component: RecipeRow,
    required: number,
    allocations: Allocation[],
  ) {
    const available = allocations.reduce((sum, row) => sum + row.quantity, 0);
    if (available + 1e-8 < required) {
      const unit = component.componentUnit ? ` ${component.componentUnit}` : '';
      throw new BadRequestException(
        `Không đủ "${component.componentName}" tại kho quầy: còn ${money(available)}${unit}, cần ${money(required)}${unit}.`,
      );
    }
  }

  private async restoreConsumptions(
    database: DatabaseClient,
    batchId: number,
    branchId: number,
    reason: string,
  ) {
    const result = await database.query<{
      consumptionId: number;
      counterId: number | null;
      sourceSemiBatchId: number | null;
      quantity: number | string;
    }>(
      `SELECT consumption_id AS "consumptionId",
              counter_id AS "counterId",
              source_semi_batch_id AS "sourceSemiBatchId",
              quantity
         FROM semi_product_batch_consumption
        WHERE batch_id = $1 AND reversed_at IS NULL
        ORDER BY consumption_id
        FOR UPDATE`,
      [batchId],
    );
    if (result.rows.length === 0) {
      throw new BadRequestException(
        'Mẻ chưa có dữ liệu lô tiêu hao để hoàn nguyên; chỉ có thể ghi nhận hao hụt.',
      );
    }

    for (const consumption of result.rows) {
      const restoredQuantity = Number(consumption.quantity);
      if (consumption.counterId !== null) {
        const source = await database.query<{
          remainingQuantity: number | string;
          exportedQuantity: number | string;
          status: string;
        }>(
          `SELECT remaining_quantity AS "remainingQuantity",
                  exported_quantity AS "exportedQuantity",
                  status
             FROM counter_inventory
            WHERE counter_id = $1 AND branch_id = $2
            FOR UPDATE`,
          [consumption.counterId, branchId],
        );
        const counter = source.rows[0];
        if (!counter || counter.status === 'DISPOSED') {
          throw new BadRequestException('Lô nguyên liệu đã bị xóa hoặc xử lý hao hụt; không thể hoàn nguyên an toàn.');
        }
        const nextQuantity = Number(counter.remainingQuantity) + restoredQuantity;
        if (nextQuantity > Number(counter.exportedQuantity) + 1e-8) {
          throw new BadRequestException('Hoàn nguyên sẽ vượt số lượng đã xuất ban đầu của lô nguyên liệu.');
        }
        await database.query(
          `UPDATE counter_inventory
              SET remaining_quantity = $1,
                  status = CASE WHEN expiry_date < CURRENT_DATE THEN 'DISPOSED' ELSE 'ACTIVE' END
            WHERE counter_id = $2`,
          [nextQuantity, consumption.counterId],
        );
      } else if (consumption.sourceSemiBatchId !== null) {
        const source = await database.query<{
          remainingQuantity: number | string;
          actualProducedQuantity: number | string;
          status: string;
        }>(
          `SELECT remaining_quantity AS "remainingQuantity",
                  actual_produced_quantity AS "actualProducedQuantity",
                  status
             FROM semi_product_batch
            WHERE batch_id = $1 AND branch_id = $2
            FOR UPDATE`,
          [consumption.sourceSemiBatchId, branchId],
        );
        const sourceBatch = source.rows[0];
        if (!sourceBatch || sourceBatch.status === 'DISPOSED') {
          throw new BadRequestException('Mẻ BTP nguồn đã bị xóa hoặc hủy; không thể hoàn nguyên an toàn.');
        }
        const nextQuantity = Number(sourceBatch.remainingQuantity) + restoredQuantity;
        if (nextQuantity > Number(sourceBatch.actualProducedQuantity) + 1e-8) {
          throw new BadRequestException('Hoàn nguyên sẽ vượt sản lượng ban đầu của mẻ BTP nguồn.');
        }
        await database.query(
          `UPDATE semi_product_batch
              SET remaining_quantity = $1,
                  status = CASE WHEN expires_at <= CURRENT_TIMESTAMP THEN 'EXPIRED' ELSE 'ACTIVE' END
            WHERE batch_id = $2`,
          [nextQuantity, consumption.sourceSemiBatchId],
        );
      } else {
        throw new BadRequestException('Bản ghi tiêu hao thiếu nguồn tồn kho để hoàn nguyên.');
      }

      await database.query(
        `UPDATE semi_product_batch_consumption
            SET reversed_at = CURRENT_TIMESTAMP,
                reversal_reason = $1
          WHERE consumption_id = $2`,
        [reason, consumption.consumptionId],
      );
    }
  }

  private async lockOpenShift(database: DatabaseClient, identity: PosIdentity) {
    const result = await database.query<{ shiftId: number }>(
      `SELECT shift_id AS "shiftId"
         FROM work_shift
        WHERE branch_id = $1
          AND employee_id = $2
          AND shift_status = 'open'
        ORDER BY open_time DESC, shift_id DESC
        LIMIT 2
        FOR UPDATE`,
      [identity.branchId, identity.employeeId],
    );
    if (result.rows.length !== 1) {
      throw new BadRequestException(
        result.rows.length === 0
          ? 'Cần có đúng một ca đang mở để thao tác mẻ bán thành phẩm.'
          : 'Tìm thấy nhiều ca đang mở; vui lòng yêu cầu quản lý xử lý trước.',
      );
    }
    return result.rows[0].shiftId;
  }

  private async getLockedBatch(database: DatabaseClient, batchId: number, branchId: number) {
    const result = await database.query<BatchRow>(
      `${batchSelect}
       WHERE batch.batch_id = $1 AND batch.branch_id = $2
       FOR UPDATE OF batch`,
      [batchId, branchId],
    );
    return requireRow(result.rows, 'Mẻ bán thành phẩm');
  }

  private async getBatchDetails(database: DatabaseClient, batchId: number, branchId: number) {
    const result = await database.query<BatchRow>(
      `${batchSelect}
       WHERE batch.batch_id = $1 AND batch.branch_id = $2`,
      [batchId, branchId],
    );
    const batch = requireRow(result.rows, 'Mẻ bán thành phẩm');
    const consumptions = await database.query(
      `SELECT consumption.consumption_id AS "consumptionId",
              consumption.recipe_detail_id AS "recipeDetailId",
              consumption.component_type AS "componentType",
              consumption.ingredient_id AS "ingredientId",
              consumption.component_semi_product_id AS "componentSemiProductId",
              consumption.component_name_snapshot AS "componentName",
              consumption.component_unit_snapshot AS "componentUnit",
              consumption.counter_id AS "counterId",
              counter.batch_code AS "counterBatchCode",
              consumption.source_semi_batch_id AS "sourceSemiBatchId",
              source.batch_code AS "sourceBatchCode",
              consumption.quantity,
              consumption.unit_cost AS "unitCost",
              consumption.reversed_at AS "reversedAt",
              consumption.reversal_reason AS "reversalReason",
              consumption.created_at AS "createdAt"
         FROM semi_product_batch_consumption consumption
         LEFT JOIN counter_inventory counter ON counter.counter_id = consumption.counter_id
         LEFT JOIN semi_product_batch source
           ON source.batch_id = consumption.source_semi_batch_id
        WHERE consumption.batch_id = $1
        ORDER BY consumption.consumption_id`,
      [batchId],
    );
    return { ...batch, consumptions: consumptions.rows };
  }

  private assertActive(batch: BatchRow) {
    if (batch.status !== 'ACTIVE' || new Date(batch.expiresAt).getTime() <= Date.now()) {
      throw new BadRequestException('Mẻ không còn hoạt động hoặc đã hết hạn.');
    }
  }

  private assertEditable(batch: BatchRow, shiftId: number, employeeId: number) {
    this.assertActive(batch);
    if (batch.shiftId !== shiftId || batch.cookedById !== employeeId) {
      throw new BadRequestException('Chỉ người tạo mẻ mới được sửa mẻ trong ca đã tạo.');
    }
    if (Number(batch.remainingQuantity) !== Number(batch.actualProducedQuantity)) {
      throw new BadRequestException('Chỉ được sửa mẻ khi mẻ chưa được sử dụng.');
    }
  }
}
