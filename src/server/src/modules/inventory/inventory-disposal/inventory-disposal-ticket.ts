import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { DATABASE } from '../../../database/database.module.js';
import type { TransactionalDatabaseClient } from '../../../database/database.types.js';
import type { PosIdentity } from '../../../common/pos-identity.js';
import type { CreateDisposalTicketDto } from './dto/create-disposal-ticket.dto.js';

type BranchDisposalDetail = { batchId: number; quantity: number };
type CounterDisposalDetail = { counterId: number; quantity: number };
type CounterDisposalContext = {
  branchId: number;
  employeeId: number | null;
  createdByRole: 'ADMIN' | 'STAFF';
  confirmedById: number | null;
  supplierId: number | null;
  shiftId: number | null;
  requireOpenShift: boolean;
};

const disposalTicketSelect = `
  SELECT ticket.ticket_id AS "ticketId",
         ticket.ticket_code AS "ticketCode",
         ticket.branch_id AS "branchId",
         branch.branch_name AS "branchName",
         ticket.disposal_time AS "disposalTime",
         ticket.employee_id AS "employeeId",
         ticket.created_by_role AS "createdByRole",
         ticket.confirmed_by_id AS "confirmedById",
         ticket.supplier_id AS "supplierId",
         ticket.shift_id AS "shiftId",
         ticket.inventory_scope AS "inventoryScope",
         ticket.reason,
         ticket.evidence_image_url AS "evidenceImageUrl",
         ticket.note,
         ticket.total_amount AS "totalAmount",
         ticket.processing_status AS "processingStatus",
         ticket.created_at AS "createdAt",
         ticket.updated_at AS "updatedAt"`;

@Injectable()
export class InventoryDisposalTicket {
  ticket_id!: number;
  ticket_code!: string;
  branch_id!: number;
  disposal_time!: Date | string;
  employee_id!: number | null;
  created_by_role!: 'ADMIN' | 'STAFF';
  confirmed_by_id!: number | null;
  supplier_id!: number | null;
  shift_id!: number | null;
  inventory_scope!: 'BRANCH' | 'COUNTER';
  reason!: string | null;
  evidence_image_url!: string | null;
  note!: string | null;
  total_amount!: number | string;
  processing_status!: 'pending' | 'recordedWarning' | 'completed' | 'cancelled';
  created_at!: Date | string;
  updated_at!: Date | string;

  constructor(
    @Inject(DATABASE) private readonly database: TransactionalDatabaseClient,
  ) {}

  createTicket(input: CreateDisposalTicketDto, identity: PosIdentity) {
    if (input.details.length === 0) {
      throw new BadRequestException('Phiếu hủy phải có ít nhất một chi tiết.');
    }

    const inventoryScope = identity.roleCode === 'ADMIN'
      ? input.inventoryScope ?? 'BRANCH'
      : 'COUNTER';
    const branchId = identity.roleCode === 'ADMIN' ? input.branchId : identity.branchId;
    if (!branchId) throw new BadRequestException('Vui lòng chọn chi nhánh.');

    const branchDetails: BranchDisposalDetail[] = [];
    const counterDetails: CounterDisposalDetail[] = [];
    for (const detail of input.details) {
      if (inventoryScope === 'BRANCH') {
        if (detail.batchId === undefined || detail.counterId !== undefined) {
          throw new BadRequestException('Phiếu hủy kho chi nhánh chỉ nhận batchId.');
        }
        branchDetails.push({ batchId: detail.batchId, quantity: detail.quantity });
      } else {
        if (detail.counterId === undefined || detail.batchId !== undefined) {
          throw new BadRequestException('Phiếu hủy kho quầy chỉ nhận counterId.');
        }
        counterDetails.push({ counterId: detail.counterId, quantity: detail.quantity });
      }
    }
    const detailIds = inventoryScope === 'BRANCH'
      ? branchDetails.map(detail => detail.batchId)
      : counterDetails.map(detail => detail.counterId);
    if (new Set(detailIds).size !== detailIds.length) {
      throw new BadRequestException('Mỗi lô chỉ được xuất hiện một lần trong phiếu hủy.');
    }

    const ticketCode = `DSP-${randomUUID()}`;
    const context: CounterDisposalContext = {
      branchId,
      employeeId: identity.employeeId,
      createdByRole: identity.roleCode === 'ADMIN' ? 'ADMIN' : 'STAFF',
      confirmedById: null,
      supplierId: null,
      shiftId: input.shiftId ?? null,
      requireOpenShift: identity.roleCode !== 'ADMIN',
    };

    if (inventoryScope === 'COUNTER') {
      return this.createCounterTicket(input, ticketCode, context, counterDetails);
    }
    return this.createBranchTicket(
      { ...input, branchId, inventoryScope },
      ticketCode,
      context.employeeId,
      context.supplierId,
      context.shiftId,
      branchDetails,
    );
  }

  async findTickets(branchId?: number) {
    const result = await this.database.query(
      `${disposalTicketSelect},
       (SELECT COUNT(*)::int
          FROM inventory_disposal_detail detail
         WHERE detail.ticket_id = ticket.ticket_id) AS "detailCount"
         FROM inventory_disposal_ticket ticket
         JOIN branch ON branch.branch_id = ticket.branch_id
        WHERE ($1::int IS NULL OR ticket.branch_id = $1)
        ORDER BY ticket.disposal_time DESC, ticket.ticket_id DESC`,
      [branchId ?? null],
    );
    return result.rows;
  }

  async getTicketById(id: number, branchId?: number) {
    const result = await this.database.query(
      `SELECT ticket.ticket_id AS "ticketId",
              ticket.ticket_code AS "ticketCode",
              ticket.branch_id AS "branchId",
              branch.branch_name AS "branchName",
              ticket.disposal_time AS "disposalTime",
              ticket.employee_id AS "employeeId",
              ticket.created_by_role AS "createdByRole",
              ticket.confirmed_by_id AS "confirmedById",
              ticket.supplier_id AS "supplierId",
              ticket.shift_id AS "shiftId",
              ticket.inventory_scope AS "inventoryScope",
              ticket.reason,
              ticket.evidence_image_url AS "evidenceImageUrl",
              ticket.note,
              ticket.total_amount AS "totalAmount",
              ticket.processing_status AS "processingStatus",
              ticket.created_at AS "createdAt",
              ticket.updated_at AS "updatedAt",
              COALESCE(
                (
                  SELECT jsonb_agg(
                    jsonb_build_object(
                      'detailId', detail.detail_id,
                      'batchId', batch.batch_id,
                      'counterId', detail.counter_id,
                      'batchCode', batch.batch_code,
                      'itemType', batch.item_type,
                      'productId', batch.product_id,
                      'ingredientId', batch.ingredient_id,
                      'itemName', batch.item_name_snapshot,
                      'unit', batch.item_unit_snapshot,
                      'quantity', detail.quantity,
                      'unitCost', detail.unit_cost,
                      'totalCost', detail.quantity * detail.unit_cost
                    )
                    ORDER BY detail.detail_id
                  )
                  FROM inventory_disposal_detail detail
                  JOIN inventory_batch batch ON batch.batch_id = detail.batch_id
                  WHERE detail.ticket_id = ticket.ticket_id
                ),
                '[]'::jsonb
              ) AS details
         FROM inventory_disposal_ticket ticket
         JOIN branch ON branch.branch_id = ticket.branch_id
        WHERE ticket.ticket_id = $1
          AND ($2::int IS NULL OR ticket.branch_id = $2)`,
      [id, branchId ?? null],
    );

    const ticket = result.rows[0];
    if (!ticket) {
      throw new NotFoundException('Disposal ticket not found');
    }
    return ticket;
  }

  private async createBranchTicket(
    input: CreateDisposalTicketDto,
    ticketCode: string,
    employeeId: number | null,
    supplierId: number | null,
    shiftId: number | null,
    details: BranchDisposalDetail[],
  ) {
    const inputDetails = details.map(detail => ({
      batchId: detail.batchId,
      quantity: detail.quantity,
    }));

    const result = await this.database.query(
      `WITH input_details AS (
         SELECT (line.value ->> 'batchId')::int AS batch_id,
                (line.value ->> 'quantity')::numeric AS quantity
           FROM jsonb_array_elements($10::jsonb) AS line(value)
       ),
       locked_batches AS MATERIALIZED (
         SELECT batch.batch_id,
                batch.remaining_quantity,
                batch.unit_cost
           FROM inventory_batch batch
           JOIN input_details detail ON detail.batch_id = batch.batch_id
          WHERE batch.branch_id = $2
            AND batch.deleted_at IS NULL
            AND batch.processing_status IN ('active', 'expired')
            AND batch.remaining_quantity > 0
            AND batch.remaining_quantity >= detail.quantity
          ORDER BY batch.batch_id
          FOR UPDATE OF batch
       ),
       detail_summary AS (
         SELECT COUNT(*) AS line_count,
                COUNT(locked.batch_id) AS valid_line_count,
                ROUND(
                  COALESCE(SUM(detail.quantity * locked.unit_cost), 0),
                  2
                ) AS total_amount
           FROM input_details detail
           LEFT JOIN locked_batches locked ON locked.batch_id = detail.batch_id
       ),
       eligible_context AS (
         SELECT branch.branch_id,
                employee.employee_id,
                supplier.supplier_id,
                shift.shift_id,
                summary.total_amount
           FROM branch
           LEFT JOIN employee
             ON employee.employee_id = $4
            AND employee.deleted_at IS NULL
           LEFT JOIN supplier
             ON supplier.supplier_id = $5
            AND supplier.deleted_at IS NULL
           LEFT JOIN work_shift shift
             ON shift.shift_id = $6
            AND shift.branch_id = branch.branch_id
          CROSS JOIN detail_summary summary
          WHERE branch.branch_id = $2
            AND branch.deleted_at IS NULL
            AND branch.is_active = TRUE
            AND ($5::int IS NULL OR supplier.supplier_id IS NOT NULL)
            AND ($6::int IS NULL OR shift.shift_id IS NOT NULL)
            AND summary.line_count > 0
            AND summary.line_count = summary.valid_line_count
       ),
       inserted_ticket AS (
         INSERT INTO inventory_disposal_ticket (
           ticket_code, branch_id, disposal_time, employee_id,
           created_by_role, confirmed_by_id, supplier_id, shift_id,
           inventory_scope, reason, evidence_image_url, note,
           total_amount, processing_status
         )
         SELECT $1,
                context.branch_id,
                COALESCE($3::timestamptz, CURRENT_TIMESTAMP),
                context.employee_id,
                'ADMIN',
                NULL,
                context.supplier_id,
                context.shift_id,
                'BRANCH',
                $7,
                NULLIF($8::text, ''),
                NULLIF($9::text, ''),
                context.total_amount,
                'pending'
           FROM eligible_context context
         RETURNING ticket_id, ticket_code, branch_id, disposal_time,
                   employee_id, created_by_role, confirmed_by_id,
                   supplier_id, shift_id, inventory_scope, reason, evidence_image_url,
                   note, total_amount, processing_status, created_at, updated_at
       ),
       inserted_details AS (
         INSERT INTO inventory_disposal_detail (
           ticket_id, batch_id, quantity, unit_cost
         )
         SELECT ticket.ticket_id,
                detail.batch_id,
                detail.quantity,
                locked.unit_cost
           FROM input_details detail
           JOIN locked_batches locked ON locked.batch_id = detail.batch_id
           CROSS JOIN inserted_ticket ticket
         RETURNING detail_id, ticket_id, batch_id, counter_id, quantity, unit_cost
       )
       SELECT ticket.ticket_id AS "ticketId",
              ticket.ticket_code AS "ticketCode",
              ticket.branch_id AS "branchId",
              branch.branch_name AS "branchName",
              ticket.disposal_time AS "disposalTime",
              ticket.employee_id AS "employeeId",
              ticket.created_by_role AS "createdByRole",
              ticket.confirmed_by_id AS "confirmedById",
              ticket.supplier_id AS "supplierId",
              ticket.shift_id AS "shiftId",
              ticket.inventory_scope AS "inventoryScope",
              ticket.reason,
              ticket.evidence_image_url AS "evidenceImageUrl",
              ticket.note,
              ticket.total_amount AS "totalAmount",
              ticket.processing_status AS "processingStatus",
              ticket.created_at AS "createdAt",
              ticket.updated_at AS "updatedAt",
              COALESCE(
                (
                  SELECT jsonb_agg(
                    jsonb_build_object(
                      'detailId', detail.detail_id,
                      'batchId', batch.batch_id,
                      'counterId', detail.counter_id,
                      'batchCode', batch.batch_code,
                      'itemType', batch.item_type,
                      'productId', batch.product_id,
                      'ingredientId', batch.ingredient_id,
                      'itemName', batch.item_name_snapshot,
                      'unit', batch.item_unit_snapshot,
                      'quantity', detail.quantity,
                      'unitCost', detail.unit_cost,
                      'totalCost', detail.quantity * detail.unit_cost,
                      'remainingQuantity', batch.remaining_quantity,
                      'processingStatus', batch.processing_status
                    )
                    ORDER BY detail.detail_id
                  )
                  FROM inserted_details detail
                  JOIN inventory_batch batch ON batch.batch_id = detail.batch_id
                  WHERE detail.ticket_id = ticket.ticket_id
                ),
                '[]'::jsonb
              ) AS details
         FROM inserted_ticket ticket
         JOIN branch ON branch.branch_id = ticket.branch_id`,
      [
        ticketCode,
        input.branchId,
        input.disposalTime ?? null,
        employeeId,
        supplierId,
        shiftId,
        input.reason,
        input.evidenceImageUrl ?? null,
        input.note ?? null,
        JSON.stringify(inputDetails),
      ],
    );

    const ticket = result.rows[0];
    if (!ticket) {
      throw new BadRequestException(
        'Không thể tạo phiếu hủy: chi nhánh hoặc một lô không hợp lệ, không còn tồn, hay không thuộc chi nhánh đã chọn.',
      );
    }
    return ticket;
  }

  async createCounterTicket(
    input: CreateDisposalTicketDto,
    ticketCode: string,
    context: CounterDisposalContext,
    details: CounterDisposalDetail[],
  ) {
    if (new Set(details.map(detail => detail.counterId)).size !== details.length) {
      throw new BadRequestException('Mỗi lô quầy chỉ được xuất hiện một lần trong phiếu hủy.');
    }

    return this.database.transaction(async database => {
      const branchResult = await database.query<{
        branchId: number;
        branchName: string;
      }>(
        `SELECT branch_id AS "branchId", branch_name AS "branchName"
           FROM branch
          WHERE branch_id = $1
            AND deleted_at IS NULL
            AND is_active = TRUE
          FOR SHARE`,
        [context.branchId],
      );
      const branch = branchResult.rows[0];
      if (!branch) {
        throw new BadRequestException('Chi nhánh không tồn tại hoặc đã ngừng hoạt động.');
      }

      if (context.requireOpenShift && context.employeeId === null) {
        throw new BadRequestException('Không xác định được nhân viên đang đăng nhập.');
      }
      if (context.employeeId !== null) {
        const employeeResult = await database.query<{ employeeId: number; branchId: number | null }>(
          `SELECT employee_id AS "employeeId", branch_id AS "branchId"
             FROM employee
            WHERE employee_id = $1
              AND deleted_at IS NULL`,
          [context.employeeId],
        );
        const employee = employeeResult.rows[0];
        if (!employee) throw new NotFoundException('Không tìm thấy nhân viên lập phiếu.');
        if (context.requireOpenShift && employee.branchId !== context.branchId) {
          throw new BadRequestException('Nhân viên không thuộc chi nhánh của phiên đăng nhập.');
        }
      }

      let shiftId = context.shiftId;
      if (context.requireOpenShift) {
        const shiftResult = await database.query<{ shiftId: number }>(
          `SELECT shift_id AS "shiftId"
             FROM work_shift
            WHERE branch_id = $1
              AND employee_id = $2
              AND shift_status = 'open'
              AND ($3::int IS NULL OR shift_id = $3)
            ORDER BY open_time DESC, shift_id DESC
            LIMIT 2
            FOR UPDATE`,
          [context.branchId, context.employeeId, context.shiftId],
        );
        if (shiftResult.rows.length !== 1) {
          throw new BadRequestException(
            shiftResult.rows.length === 0
              ? 'Cần có một ca làm việc đang mở để lập phiếu hủy kho quầy.'
              : 'Có nhiều ca đang mở; vui lòng yêu cầu quản lý xử lý trước.',
          );
        }
        shiftId = shiftResult.rows[0].shiftId;
      } else if (shiftId !== null) {
        const shiftResult = await database.query(
          `SELECT shift_id
             FROM work_shift
            WHERE shift_id = $1
              AND branch_id = $2
            FOR SHARE`,
          [shiftId, context.branchId],
        );
        if (shiftResult.rows.length === 0) {
          throw new BadRequestException('Ca làm việc không thuộc chi nhánh đã chọn.');
        }
      }

      if (context.supplierId !== null) {
        const supplierResult = await database.query(
          `SELECT supplier_id
             FROM supplier
            WHERE supplier_id = $1
              AND deleted_at IS NULL`,
          [context.supplierId],
        );
        if (supplierResult.rows.length === 0) {
          throw new BadRequestException('Nhà cung cấp không tồn tại.');
        }
      }

      const stockResult = await database.query<{
        counterId: number;
        batchId: number;
        batchCode: string;
        itemType: string;
        productId: number | null;
        ingredientId: number | null;
        itemName: string;
        unit: string;
        remainingQuantity: string | number;
        unitCost: string | number;
      }>(
        `SELECT counter.counter_id AS "counterId",
                counter.source_batch_id AS "batchId",
                counter.batch_code AS "batchCode",
                counter.item_type AS "itemType",
                counter.product_id AS "productId",
                counter.ingredient_id AS "ingredientId",
                batch.item_name_snapshot AS "itemName",
                batch.item_unit_snapshot AS unit,
                counter.remaining_quantity AS "remainingQuantity",
                batch.unit_cost AS "unitCost"
           FROM counter_inventory counter
           JOIN inventory_batch batch ON batch.batch_id = counter.source_batch_id
          WHERE counter.branch_id = $1
            AND counter.counter_id = ANY($2::int[])
            AND counter.status = 'ACTIVE'
            AND counter.remaining_quantity > 0
          ORDER BY counter.counter_id
          FOR UPDATE OF counter`,
        [context.branchId, details.map(detail => detail.counterId)],
      );
      const stockById = new Map(
        stockResult.rows.map(stock => [stock.counterId, stock]),
      );
      if (stockById.size !== details.length) {
        throw new BadRequestException(
          'Một hoặc nhiều lô không tồn tại, đã hết hoặc không thuộc chi nhánh đã chọn.',
        );
      }

      const detailsWithCost = details.map(detail => {
        const stock = stockById.get(detail.counterId);
        if (!stock || detail.quantity > Number(stock.remainingQuantity)) {
          throw new BadRequestException(
            `Không đủ tồn kho quầy cho lô ${detail.counterId}.`,
          );
        }
        return { ...detail, batchId: stock.batchId, unitCost: stock.unitCost };
      });
      const totalResult = await database.query<{ totalAmount: string }>(
        `SELECT ROUND(
                  COALESCE(
                    SUM((line.value ->> 'quantity')::numeric *
                        (line.value ->> 'unitCost')::numeric),
                    0
                  ),
                  2
                ) AS "totalAmount"
           FROM jsonb_array_elements($1::jsonb) AS line(value)`,
        [JSON.stringify(detailsWithCost)],
      );
      const totalAmount = totalResult.rows[0]?.totalAmount;
      if (totalAmount === undefined) {
        throw new BadRequestException('Không thể tính giá trị tổn thất của phiếu hủy.');
      }

      const ticketResult = await database.query<{
        ticketId: number;
        ticketCode: string;
        disposalTime: string;
        createdAt: string;
        updatedAt: string;
      }>(
        `INSERT INTO inventory_disposal_ticket (
           ticket_code, branch_id, disposal_time, employee_id,
           created_by_role, confirmed_by_id, supplier_id, shift_id,
           inventory_scope, reason, evidence_image_url, note,
           total_amount, processing_status
         )
         VALUES (
           $1, $2, COALESCE($3::timestamptz, CURRENT_TIMESTAMP), $4,
           $5, $6, $7, $8, 'COUNTER', $9, NULLIF($10::text, ''),
           NULLIF($11::text, ''), $12, 'pending'
         )
         RETURNING ticket_id AS "ticketId",
                   ticket_code AS "ticketCode",
                   disposal_time AS "disposalTime",
                   created_at AS "createdAt",
                   updated_at AS "updatedAt"`,
        [
          ticketCode,
          context.branchId,
          context.requireOpenShift ? null : input.disposalTime ?? null,
          context.employeeId,
          context.createdByRole,
          context.confirmedById,
          context.supplierId,
          shiftId,
          input.reason,
          input.evidenceImageUrl ?? null,
          input.note ?? null,
          totalAmount,
        ],
      );
      const ticket = ticketResult.rows[0];
      if (!ticket) throw new BadRequestException('Không thể tạo phiếu hủy kho quầy.');

      const insertedDetails = [];
      for (const detail of detailsWithCost) {
        const detailResult = await database.query<{ detailId: number }>(
          `INSERT INTO inventory_disposal_detail (
             ticket_id, batch_id, counter_id, quantity, unit_cost
           )
           VALUES ($1, $2, $3, $4, $5)
           RETURNING detail_id AS "detailId"`,
          [
            ticket.ticketId,
            detail.batchId,
            detail.counterId,
            detail.quantity,
            detail.unitCost,
          ],
        );
        const source = stockById.get(detail.counterId)!;
        insertedDetails.push({
          detailId: detailResult.rows[0]?.detailId,
          batchId: detail.batchId,
          counterId: detail.counterId,
          batchCode: source.batchCode,
          itemType: source.itemType,
          productId: source.productId,
          ingredientId: source.ingredientId,
          itemName: source.itemName,
          unit: source.unit,
          quantity: detail.quantity,
          unitCost: detail.unitCost,
          totalCost: detail.quantity * Number(detail.unitCost),
          remainingQuantity: source.remainingQuantity,
          processingStatus: 'ACTIVE',
        });
      }

      return {
        ticketId: ticket.ticketId,
        ticketCode: ticket.ticketCode,
        branchId: context.branchId,
        branchName: branch.branchName,
        disposalTime: ticket.disposalTime,
        employeeId: context.employeeId,
        createdByRole: context.createdByRole,
        confirmedById: context.confirmedById,
        supplierId: context.supplierId,
        shiftId,
        inventoryScope: 'COUNTER',
        reason: input.reason,
        evidenceImageUrl: input.evidenceImageUrl ?? null,
        note: input.note ?? null,
        totalAmount,
        processingStatus: 'pending',
        createdAt: ticket.createdAt,
        updatedAt: ticket.updatedAt,
        details: insertedDetails,
      };
    });
  }

  async approveTicket(
    id: number,
    employeeId: number | null,
    branchId?: number,
  ) {
    await this.database.transaction(async database => {
      const ticketResult = await database.query(
        `SELECT branch_id AS "branchId",
                inventory_scope AS "inventoryScope",
                processing_status AS "processingStatus"
           FROM inventory_disposal_ticket
          WHERE ticket_id = $1
            AND ($2::int IS NULL OR branch_id = $2)
          FOR UPDATE`,
        [id, branchId ?? null],
      );
      const ticket = ticketResult.rows[0];
      if (!ticket) throw new NotFoundException('Disposal ticket not found');
      if (ticket.processingStatus !== 'pending') {
        throw new BadRequestException('Chỉ có thể duyệt phiếu hao hụt đang chờ duyệt.');
      }

      if (ticket.inventoryScope === 'BRANCH') {
        const detailResult = await database.query(
          `SELECT detail.batch_id AS "batchId", detail.quantity
             FROM inventory_disposal_detail detail
            WHERE detail.ticket_id = $1
              AND detail.counter_id IS NULL
            ORDER BY detail.batch_id`,
          [id],
        );
        if (detailResult.rows.length === 0) {
          throw new BadRequestException('Phiếu hao hụt không có chi tiết hợp lệ.');
        }
        const batchIds = detailResult.rows.map(detail => Number(detail.batchId));
        if (new Set(batchIds).size !== batchIds.length) {
          throw new BadRequestException('Phiếu hao hụt có lô bị trùng.');
        }
        const lockedResult = await database.query(
          `SELECT batch.batch_id AS "batchId"
             FROM inventory_batch batch
            WHERE batch.batch_id = ANY($1::int[])
              AND batch.branch_id = $2
              AND batch.deleted_at IS NULL
            ORDER BY batch.batch_id
            FOR UPDATE`,
          [batchIds, ticket.branchId],
        );
        if (lockedResult.rows.length !== detailResult.rows.length) {
          throw new BadRequestException('Một hoặc nhiều lô không còn thuộc chi nhánh này.');
        }
        for (const detail of detailResult.rows) {
          const updateResult = await database.query(
            `UPDATE inventory_batch
                SET remaining_quantity = remaining_quantity - $2,
                    processing_status = CASE
                      WHEN remaining_quantity - $2 = 0 THEN 'disposed'
                      WHEN expiry_date < CURRENT_DATE THEN 'expired'
                      ELSE 'active'
                    END
              WHERE batch_id = $1
                AND branch_id = $3
                AND deleted_at IS NULL
                AND remaining_quantity >= $2
            RETURNING batch_id`,
            [detail.batchId, detail.quantity, ticket.branchId],
          );
          if (updateResult.rows.length !== 1) {
            throw new BadRequestException(
              `Không đủ tồn kho chi nhánh cho lô ${detail.batchId}.`,
            );
          }
        }
      } else if (ticket.inventoryScope === 'COUNTER') {
        const detailResult = await database.query(
          `SELECT detail.counter_id AS "counterId", detail.quantity
             FROM inventory_disposal_detail detail
            WHERE detail.ticket_id = $1
              AND detail.counter_id IS NOT NULL
            ORDER BY detail.counter_id`,
          [id],
        );
        if (detailResult.rows.length === 0) {
          throw new BadRequestException('Phiếu hao hụt không có chi tiết hợp lệ.');
        }
        const counterIds = detailResult.rows.map(detail => Number(detail.counterId));
        if (new Set(counterIds).size !== counterIds.length) {
          throw new BadRequestException('Phiếu hao hụt có lô quầy bị trùng.');
        }
        const lockedResult = await database.query(
          `SELECT counter_id
             FROM counter_inventory
            WHERE counter_id = ANY($1::int[])
              AND branch_id = $2
              AND status = 'ACTIVE'
              AND remaining_quantity > 0
            ORDER BY counter_id
            FOR UPDATE`,
          [counterIds, ticket.branchId],
        );
        if (lockedResult.rows.length !== detailResult.rows.length) {
          throw new BadRequestException('Một hoặc nhiều lô quầy không còn khả dụng.');
        }
        for (const detail of detailResult.rows) {
          const updateResult = await database.query(
            `UPDATE counter_inventory
                SET remaining_quantity = remaining_quantity - $2,
                    status = CASE
                      WHEN remaining_quantity - $2 = 0 THEN 'DISPOSED'
                      ELSE 'ACTIVE'
                    END
              WHERE counter_id = $1
                AND branch_id = $3
                AND status = 'ACTIVE'
                AND remaining_quantity >= $2
            RETURNING counter_id`,
            [detail.counterId, detail.quantity, ticket.branchId],
          );
          if (updateResult.rows.length !== 1) {
            throw new BadRequestException(
              `Không đủ tồn kho quầy cho lô ${detail.counterId}.`,
            );
          }
        }
      } else {
        throw new BadRequestException('Phạm vi tồn kho của phiếu không hợp lệ.');
      }

      const updateTicketResult = await database.query(
        `UPDATE inventory_disposal_ticket
            SET processing_status = 'completed',
                confirmed_by_id = $2,
                updated_at = CURRENT_TIMESTAMP
          WHERE ticket_id = $1
            AND processing_status = 'pending'
        RETURNING ticket_id`,
        [id, employeeId],
      );
      if (updateTicketResult.rows.length !== 1) {
        throw new BadRequestException('Không thể hoàn tất duyệt phiếu hao hụt.');
      }
    });
    return this.getTicketById(id, branchId);
  }

  async cancelTicket(id: number, branchId?: number) {
    const result = await this.database.query(
      `UPDATE inventory_disposal_ticket
          SET processing_status = 'cancelled',
              updated_at = CURRENT_TIMESTAMP
        WHERE ticket_id = $1
          AND processing_status = 'pending'
          AND ($2::int IS NULL OR branch_id = $2)
      RETURNING ticket_id`,
      [id, branchId ?? null],
    );
    if (result.rows.length !== 1) {
      throw new BadRequestException(
        'Chỉ có thể hủy phiếu kho đang chờ duyệt trong phạm vi chi nhánh được phép.',
      );
    }
    return this.getTicketById(id, branchId);
  }
}
