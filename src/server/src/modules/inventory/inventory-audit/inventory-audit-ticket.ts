import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { DATABASE } from '../../../database/database.module.js';
import type {
  TransactionalDatabaseClient,
} from '../../../database/database.types.js';
import type { CreateAuditTicketDto } from './dto/create-audit-ticket.dto.js';

@Injectable()
export class InventoryAuditTicket {
  ticket_id!: number;
  ticket_code!: string;
  branch_id!: number;
  audit_time!: Date | string;
  shift_id!: number | null;
  employee_id!: number | null;
  confirmed_by_id!: number | null;
  note!: string | null;
  processing_status!: 'draft' | 'pending' | 'completed' | 'cancelled';
  created_at!: Date | string;
  updated_at!: Date | string;

  constructor(
    @Inject(DATABASE) private readonly database: TransactionalDatabaseClient,
  ) {}

  createTicket(input: CreateAuditTicketDto, employeeId: number | null) {
    this.validateDetails(input);
    return this.insertTicket(input, `AUD-${randomUUID()}`, employeeId);
  }

  updateTicket(id: number, input: CreateAuditTicketDto, branchId?: number) {
    this.validateDetails(input);
    return this.updateTicketDetails(id, input, branchId);
  }

  private validateDetails(input: CreateAuditTicketDto) {
    const batchIds = input.details.map((detail) => detail.batchId);
    if (new Set(batchIds).size !== batchIds.length) {
      throw new BadRequestException(
        'Each inventory batch can appear only once in an audit ticket.',
      );
    }
  }

  async findTickets(branchId?: number) {
    const result = await this.database.query(
      `SELECT ticket.ticket_id AS "ticketId",
              ticket.ticket_code AS "ticketCode",
              ticket.branch_id AS "branchId",
              branch.branch_name AS "branchName",
              ticket.audit_time AS "auditTime",
              ticket.shift_id AS "shiftId",
              ticket.employee_id AS "employeeId",
              ticket.confirmed_by_id AS "confirmedById",
              ticket.note,
              ticket.processing_status AS "processingStatus",
              COUNT(detail.detail_id)::int AS "detailCount",
              ticket.created_at AS "createdAt",
              ticket.updated_at AS "updatedAt"
         FROM inventory_audit_ticket ticket
         JOIN branch ON branch.branch_id = ticket.branch_id
         LEFT JOIN inventory_audit_detail detail
           ON detail.ticket_id = ticket.ticket_id
        WHERE ($1::int IS NULL OR ticket.branch_id = $1)
        GROUP BY ticket.ticket_id, branch.branch_name
        ORDER BY ticket.audit_time DESC, ticket.ticket_id DESC`,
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
              ticket.audit_time AS "auditTime",
              ticket.shift_id AS "shiftId",
              ticket.employee_id AS "employeeId",
              ticket.confirmed_by_id AS "confirmedById",
              ticket.note,
              ticket.processing_status AS "processingStatus",
              ticket.created_at AS "createdAt",
              ticket.updated_at AS "updatedAt",
              COALESCE(
                jsonb_agg(
                  jsonb_build_object(
                    'detailId', detail.detail_id,
                    'batchId', batch.batch_id,
                    'batchCode', batch.batch_code,
                    'itemType', batch.item_type,
                    'productId', batch.product_id,
                    'ingredientId', batch.ingredient_id,
                    'itemName', batch.item_name_snapshot,
                    'unit', batch.item_unit_snapshot,
                    'bookQuantity', detail.book_quantity,
                    'physicalQuantity', detail.physical_quantity,
                    'differenceQuantity', detail.difference_quantity
                  ) ORDER BY detail.detail_id
                ) FILTER (WHERE detail.detail_id IS NOT NULL),
                '[]'::jsonb
              ) AS details
         FROM inventory_audit_ticket ticket
         JOIN branch ON branch.branch_id = ticket.branch_id
         LEFT JOIN inventory_audit_detail detail
           ON detail.ticket_id = ticket.ticket_id
         LEFT JOIN inventory_batch batch ON batch.batch_id = detail.batch_id
        WHERE ticket.ticket_id = $1
          AND ($2::int IS NULL OR ticket.branch_id = $2)
        GROUP BY ticket.ticket_id, branch.branch_name`,
      [id, branchId ?? null],
    );
    const ticket = result.rows[0];
    if (!ticket) throw new NotFoundException('Inventory audit ticket not found');
    return ticket;
  }

  private async insertTicket(
    input: CreateAuditTicketDto,
    ticketCode: string,
    employeeId: number | null,
  ) {
    const details = input.details.map((detail) => ({
      batchId: detail.batchId,
      physicalQuantity: detail.physicalQuantity,
    }));
    const result = await this.database.query(
      `WITH input_details AS (
         SELECT (line.value ->> 'batchId')::int AS batch_id,
                (line.value ->> 'physicalQuantity')::numeric AS physical_quantity
           FROM jsonb_array_elements($5::jsonb) AS line(value)
       ),
       locked_batches AS MATERIALIZED (
         SELECT batch.batch_id, batch.remaining_quantity
           FROM inventory_batch batch
           JOIN input_details detail ON detail.batch_id = batch.batch_id
          WHERE batch.branch_id = $2
            AND batch.deleted_at IS NULL
          ORDER BY batch.batch_id
          FOR UPDATE OF batch
       ),
       detail_summary AS (
         SELECT COUNT(*) AS line_count,
                COUNT(locked.batch_id) AS valid_line_count
           FROM input_details detail
           LEFT JOIN locked_batches locked ON locked.batch_id = detail.batch_id
       ),
       eligible_context AS (
         SELECT branch.branch_id, employee.employee_id, shift.shift_id
           FROM branch
           LEFT JOIN employee
             ON employee.employee_id = $3
            AND employee.deleted_at IS NULL
           LEFT JOIN work_shift shift
             ON shift.shift_id = $4
            AND shift.branch_id = branch.branch_id
          CROSS JOIN detail_summary summary
          WHERE branch.branch_id = $2
            AND branch.deleted_at IS NULL
            AND branch.is_active = TRUE
            AND ($3::int IS NULL OR employee.employee_id IS NOT NULL)
            AND ($4::int IS NULL OR shift.shift_id IS NOT NULL)
            AND summary.line_count > 0
            AND summary.line_count = summary.valid_line_count
       ),
       inserted_ticket AS (
         INSERT INTO inventory_audit_ticket (
           ticket_code, branch_id, shift_id, employee_id, note, processing_status
         )
         SELECT $1, context.branch_id, context.shift_id, context.employee_id,
                NULLIF($6::text, ''), 'draft'
           FROM eligible_context context
         RETURNING ticket_id, ticket_code, branch_id, audit_time, shift_id,
                   employee_id, confirmed_by_id, note, processing_status,
                   created_at, updated_at
       ),
       inserted_details AS (
         INSERT INTO inventory_audit_detail (
           ticket_id, batch_id, book_quantity, physical_quantity
         )
         SELECT ticket.ticket_id, detail.batch_id, locked.remaining_quantity,
                detail.physical_quantity
           FROM input_details detail
           JOIN locked_batches locked ON locked.batch_id = detail.batch_id
           CROSS JOIN inserted_ticket ticket
         RETURNING detail_id, ticket_id, batch_id, book_quantity,
                   physical_quantity, difference_quantity
       )
       SELECT ticket.ticket_id AS "ticketId",
              ticket.ticket_code AS "ticketCode",
              ticket.branch_id AS "branchId",
              branch.branch_name AS "branchName",
              ticket.audit_time AS "auditTime",
              ticket.shift_id AS "shiftId",
              ticket.employee_id AS "employeeId",
              ticket.confirmed_by_id AS "confirmedById",
              ticket.note,
              ticket.processing_status AS "processingStatus",
              ticket.created_at AS "createdAt",
              ticket.updated_at AS "updatedAt",
              COALESCE(
                (
                  SELECT jsonb_agg(
                    jsonb_build_object(
                      'detailId', detail.detail_id,
                      'batchId', detail.batch_id,
                      'bookQuantity', detail.book_quantity,
                      'physicalQuantity', detail.physical_quantity,
                      'differenceQuantity', detail.difference_quantity
                    ) ORDER BY detail.detail_id
                  )
                  FROM inserted_details detail
                  WHERE detail.ticket_id = ticket.ticket_id
                ),
                '[]'::jsonb
              ) AS details
         FROM inserted_ticket ticket
         JOIN branch ON branch.branch_id = ticket.branch_id`,
      [
        ticketCode,
        input.branchId,
        employeeId,
        input.shiftId ?? null,
        JSON.stringify(details),
        input.note ?? null,
      ],
    );
    const ticket = result.rows[0];
    if (!ticket) {
      throw new BadRequestException(
        'Không thể tạo phiếu kiểm kê: chi nhánh, ca làm hoặc một lô không hợp lệ.',
      );
    }
    return ticket;
  }

  private async updateTicketDetails(
    id: number,
    input: CreateAuditTicketDto,
    branchId?: number,
  ) {
    await this.database.transaction(async database => {
      const ticketResult = await database.query(
        `SELECT branch_id AS "branchId"
           FROM inventory_audit_ticket
          WHERE ticket_id = $1
            AND processing_status = 'draft'
            AND ($2::int IS NULL OR branch_id = $2)
          FOR UPDATE`,
        [id, branchId ?? null],
      );
      const ticket = ticketResult.rows[0];
      if (!ticket) {
        throw new NotFoundException('Không tìm thấy phiếu kiểm kê nháp.');
      }
      if (Number(ticket.branchId) !== input.branchId) {
        throw new BadRequestException('Không thể đổi chi nhánh của phiếu kiểm kê.');
      }

      const details = input.details.map(detail => ({
        batchId: detail.batchId,
        physicalQuantity: detail.physicalQuantity ?? null,
      }));
      const batchIds = details.map(detail => detail.batchId);
      if (new Set(batchIds).size !== batchIds.length) {
        throw new BadRequestException('Mỗi lô chỉ được kiểm kê một lần trong một phiếu.');
      }
      const lockedBatches = await database.query(
        `SELECT batch_id AS "batchId",
                quantity,
                remaining_quantity AS "remainingQuantity"
           FROM inventory_batch
          WHERE branch_id = $1
            AND batch_id = ANY($2::int[])
            AND deleted_at IS NULL
          ORDER BY batch_id
          FOR UPDATE`,
        [ticket.branchId, batchIds],
      );
      const batchById = new Map(
        lockedBatches.rows.map(batch => [Number(batch.batchId), batch]),
      );
      if (batchById.size !== batchIds.length) {
        throw new BadRequestException('Một hoặc nhiều lô không còn thuộc chi nhánh này.');
      }
      for (const detail of details) {
        const batch = batchById.get(detail.batchId);
        if (
          !batch
          || (detail.physicalQuantity !== null
            && detail.physicalQuantity > Number(batch.quantity))
        ) {
          throw new BadRequestException('Số lượng thực tế vượt số lượng ban đầu của lô.');
        }
      }

      await database.query(
        `DELETE FROM inventory_audit_detail WHERE ticket_id = $1`,
        [id],
      );
      for (const detail of details) {
        const batch = batchById.get(detail.batchId);
        if (!batch) continue;
        await database.query(
          `INSERT INTO inventory_audit_detail (
             ticket_id, batch_id, book_quantity, physical_quantity
           ) VALUES ($1, $2, $3, $4)`,
          [id, detail.batchId, batch.remainingQuantity, detail.physicalQuantity],
        );
      }
      await database.query(
        `UPDATE inventory_audit_ticket
            SET note = NULLIF($2::text, ''),
                updated_at = CURRENT_TIMESTAMP
          WHERE ticket_id = $1
            AND processing_status = 'draft'`,
        [id, input.note ?? null],
      );
    });
    return this.getTicketById(id, branchId);
  }

  async confirmTicket(
    id: number,
    employeeId: number | null,
    note?: string | null,
    branchId?: number,
  ) {
    const result = await this.database.query(
      `WITH target_ticket AS MATERIALIZED (
         SELECT ticket.ticket_id, ticket.branch_id
           FROM inventory_audit_ticket ticket
          WHERE ticket.ticket_id = $1
             AND ($4::int IS NULL OR ticket.branch_id = $4)
            AND ticket.processing_status IN ('pending', 'draft')
          FOR UPDATE
       ),
       locked_details AS MATERIALIZED (
         SELECT detail.detail_id, detail.batch_id, detail.physical_quantity,
                detail.book_quantity, batch.quantity,
                batch.remaining_quantity, batch.expiry_date
           FROM target_ticket ticket
           JOIN inventory_audit_detail detail
             ON detail.ticket_id = ticket.ticket_id
           JOIN inventory_batch batch
             ON batch.batch_id = detail.batch_id
            AND batch.branch_id = ticket.branch_id
            AND batch.deleted_at IS NULL
          ORDER BY batch.batch_id
          FOR UPDATE OF batch
       ),
       detail_summary AS (
         SELECT COUNT(detail.detail_id) AS line_count,
                COUNT(locked.batch_id) AS matched_line_count,
                COUNT(locked.batch_id) FILTER (
                  WHERE detail.physical_quantity <= locked.quantity
                    AND detail.book_quantity = locked.remaining_quantity
                ) AS valid_quantity_count
           FROM target_ticket ticket
           JOIN inventory_audit_detail detail
             ON detail.ticket_id = ticket.ticket_id
           LEFT JOIN locked_details locked ON locked.detail_id = detail.detail_id
       ),
       eligible_ticket AS (
         SELECT ticket.ticket_id, ticket.branch_id
           FROM target_ticket ticket
           CROSS JOIN detail_summary summary
          WHERE summary.line_count > 0
             AND summary.line_count = summary.matched_line_count
             AND summary.line_count = summary.valid_quantity_count
       ),
       updated_batches AS (
         UPDATE inventory_batch batch
            SET remaining_quantity = detail.physical_quantity,
                processing_status = CASE
                  WHEN detail.physical_quantity = 0 THEN 'depleted'
                  WHEN batch.expiry_date < CURRENT_DATE THEN 'expired'
                  ELSE 'active'
                END
           FROM locked_details detail
           JOIN eligible_ticket ticket ON TRUE
          WHERE batch.batch_id = detail.batch_id
            AND batch.branch_id = ticket.branch_id
         RETURNING batch.batch_id
       ),
       updated_ticket AS (
         UPDATE inventory_audit_ticket ticket
            SET processing_status = 'completed',
                confirmed_by_id = $2,
                note = COALESCE(NULLIF($3::text, ''), ticket.note)
           FROM eligible_ticket eligible
          WHERE ticket.ticket_id = eligible.ticket_id
            AND (SELECT COUNT(*) FROM updated_batches) =
                (SELECT COUNT(*) FROM locked_details)
         RETURNING ticket.ticket_id, ticket.ticket_code, ticket.branch_id,
                   ticket.audit_time, ticket.shift_id, ticket.employee_id,
                   ticket.confirmed_by_id, ticket.note, ticket.processing_status,
                   ticket.created_at, ticket.updated_at
       )
       SELECT ticket.ticket_id AS "ticketId",
              ticket.ticket_code AS "ticketCode",
              ticket.branch_id AS "branchId",
              branch.branch_name AS "branchName",
              ticket.audit_time AS "auditTime",
              ticket.shift_id AS "shiftId",
              ticket.employee_id AS "employeeId",
              ticket.confirmed_by_id AS "confirmedById",
              ticket.note,
              ticket.processing_status AS "processingStatus",
              ticket.created_at AS "createdAt",
              ticket.updated_at AS "updatedAt"
         FROM updated_ticket ticket
         JOIN branch ON branch.branch_id = ticket.branch_id`,
      [id, employeeId, note ?? null, branchId ?? null],
    );
    const ticket = result.rows[0];
    if (!ticket) {
      throw new BadRequestException(
        'Không thể chốt phiếu kiểm kê: phiếu không tồn tại/đã chốt, lô đã thay đổi tồn hoặc số lượng thực tế không hợp lệ.',
      );
    }
    return ticket;
  }

  async cancelTicket(id: number, branchId?: number) {
    const result = await this.database.query(
      `UPDATE inventory_audit_ticket
          SET processing_status = 'cancelled',
              updated_at = CURRENT_TIMESTAMP
        WHERE ticket_id = $1
          AND processing_status IN ('draft', 'pending')
          AND ($2::int IS NULL OR branch_id = $2)
      RETURNING ticket_id AS "ticketId"`,
      [id, branchId ?? null],
    );
    if (!result.rows[0]) {
      throw new NotFoundException('Không tìm thấy phiếu kiểm kê chưa chốt để hủy.');
    }
    return this.getTicketById(id, branchId);
  }
}
