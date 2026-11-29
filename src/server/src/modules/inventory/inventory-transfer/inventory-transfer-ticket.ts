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
import type { CreateTransferTicketDto } from './dto/create-transfer-ticket.dto.js';

@Injectable()
export class InventoryTransferTicket {
  transfer_id!: number;
  transfer_code!: string;
  from_branch_id!: number;
  to_branch_id!: number;
  created_by_id!: number | null;
  received_by_id!: number | null;
  from_branch_name_snapshot!: string | null;
  to_branch_name_snapshot!: string | null;
  transfer_status!: 'pending' | 'inTransit' | 'completed' | 'cancelled';
  dispatched_at!: Date | string | null;
  received_at!: Date | string | null;
  note!: string | null;
  created_at!: Date | string;
  updated_at!: Date | string;

  constructor(
    @Inject(DATABASE) private readonly database: TransactionalDatabaseClient,
  ) {}

  createTicket(input: CreateTransferTicketDto, employeeId: number | null) {
    this.validateTicketInput(input);
    return this.insertTicket(input, `TF-${randomUUID()}`, employeeId);
  }

  updateTicket(id: number, input: CreateTransferTicketDto) {
    this.validateTicketInput(input);
    return this.updatePendingTicket(id, input);
  }

  private validateTicketInput(input: CreateTransferTicketDto) {
    if (input.fromBranchId === input.toBranchId) {
      throw new BadRequestException('Source and destination branches must differ.');
    }
    const batchIds = input.details.map(detail => detail.batchId);
    if (new Set(batchIds).size !== batchIds.length) {
      throw new BadRequestException(
        'Each inventory batch can appear only once in a transfer ticket.',
      );
    }
  }

  async findTickets(branchId?: number, destinationOnly = false) {
    const result = await this.database.query(
      `SELECT ticket.transfer_id AS "transferId",
              ticket.transfer_code AS "transferCode",
              ticket.from_branch_id AS "fromBranchId",
              COALESCE(ticket.from_branch_name_snapshot, source.branch_name) AS "fromBranchName",
              ticket.to_branch_id AS "toBranchId",
              COALESCE(ticket.to_branch_name_snapshot, destination.branch_name) AS "toBranchName",
              ticket.created_by_id AS "createdById",
              ticket.received_by_id AS "receivedById",
              ticket.transfer_status AS "transferStatus",
              ticket.dispatched_at AS "dispatchedAt",
              ticket.received_at AS "receivedAt",
              ticket.note,
              COUNT(detail.transfer_detail_id)::int AS "detailCount",
              ticket.created_at AS "createdAt",
              ticket.updated_at AS "updatedAt"
         FROM inventory_transfer_ticket ticket
         JOIN branch source ON source.branch_id = ticket.from_branch_id
         JOIN branch destination ON destination.branch_id = ticket.to_branch_id
         LEFT JOIN inventory_transfer_detail detail
           ON detail.transfer_id = ticket.transfer_id
        WHERE ($1::int IS NULL OR ticket.from_branch_id = $1 OR ticket.to_branch_id = $1)
          AND (NOT $2::boolean OR ticket.to_branch_id = $1)
        GROUP BY ticket.transfer_id, source.branch_name, destination.branch_name
        ORDER BY ticket.created_at DESC, ticket.transfer_id DESC`,
      [branchId ?? null, destinationOnly],
    );
    return result.rows;
  }

  async getTicketById(id: number, destinationBranchId?: number) {
    const result = await this.database.query(
      `SELECT ticket.transfer_id AS "transferId",
              ticket.transfer_code AS "transferCode",
              ticket.from_branch_id AS "fromBranchId",
              COALESCE(ticket.from_branch_name_snapshot, source.branch_name) AS "fromBranchName",
              ticket.to_branch_id AS "toBranchId",
              COALESCE(ticket.to_branch_name_snapshot, destination.branch_name) AS "toBranchName",
              ticket.created_by_id AS "createdById",
              ticket.received_by_id AS "receivedById",
              ticket.transfer_status AS "transferStatus",
              ticket.dispatched_at AS "dispatchedAt",
              ticket.received_at AS "receivedAt",
              ticket.note,
              ticket.created_at AS "createdAt",
              ticket.updated_at AS "updatedAt",
              COALESCE(
                jsonb_agg(
                  jsonb_build_object(
                    'detailId', detail.transfer_detail_id,
                    'batchId', batch.batch_id,
                    'batchCode', batch.batch_code,
                    'itemType', batch.item_type,
                    'productId', batch.product_id,
                    'ingredientId', batch.ingredient_id,
                    'itemName', batch.item_name_snapshot,
                    'unit', batch.item_unit_snapshot,
                    'expiryDate', batch.expiry_date,
                    'quantity', detail.quantity,
                    'receivedBatchCode', (
                      SELECT received_batch.batch_code
                        FROM inventory_batch received_batch
                       WHERE received_batch.source_transfer_detail_id = detail.transfer_detail_id
                    )
                  ) ORDER BY detail.transfer_detail_id
                ) FILTER (WHERE detail.transfer_detail_id IS NOT NULL),
                '[]'::jsonb
              ) AS details
         FROM inventory_transfer_ticket ticket
         JOIN branch source ON source.branch_id = ticket.from_branch_id
         JOIN branch destination ON destination.branch_id = ticket.to_branch_id
         LEFT JOIN inventory_transfer_detail detail
           ON detail.transfer_id = ticket.transfer_id
         LEFT JOIN inventory_batch batch ON batch.batch_id = detail.batch_id
        WHERE ticket.transfer_id = $1
          AND ($2::int IS NULL OR ticket.to_branch_id = $2)
        GROUP BY ticket.transfer_id, source.branch_name, destination.branch_name`,
      [id, destinationBranchId ?? null],
    );
    const ticket = result.rows[0];
    if (!ticket) throw new NotFoundException('Inventory transfer ticket not found');
    return ticket;
  }

  private async insertTicket(
    input: CreateTransferTicketDto,
    transferCode: string,
    employeeId: number | null,
  ) {
    const details = input.details.map((detail) => ({
      batchId: detail.batchId,
      quantity: detail.quantity,
    }));
    const result = await this.database.query(
      `WITH input_details AS (
         SELECT (line.value ->> 'batchId')::int AS batch_id,
                (line.value ->> 'quantity')::numeric AS quantity
           FROM jsonb_array_elements($6::jsonb) AS line(value)
       ),
       eligible_batches AS MATERIALIZED (
         SELECT batch.batch_id, batch.remaining_quantity
           FROM inventory_batch batch
           JOIN input_details detail ON detail.batch_id = batch.batch_id
          WHERE batch.branch_id = $2
            AND batch.deleted_at IS NULL
            AND batch.processing_status = 'active'
            AND batch.expiry_date >= CURRENT_DATE
            AND batch.remaining_quantity >= detail.quantity
          ORDER BY batch.batch_id
          FOR UPDATE OF batch
       ),
       detail_summary AS (
         SELECT COUNT(*) AS line_count,
                COUNT(batch.batch_id) AS valid_line_count
           FROM input_details detail
           LEFT JOIN eligible_batches batch ON batch.batch_id = detail.batch_id
       ),
       eligible_context AS (
         SELECT source.branch_id AS from_branch_id,
                destination.branch_id AS to_branch_id,
                source.branch_name AS from_branch_name,
                destination.branch_name AS to_branch_name,
                employee.employee_id
           FROM branch source
           JOIN branch destination ON destination.branch_id = $3
           LEFT JOIN employee
             ON employee.employee_id = $4
            AND employee.deleted_at IS NULL
          CROSS JOIN detail_summary summary
          WHERE source.branch_id = $2
            AND source.deleted_at IS NULL
            AND source.is_active = TRUE
            AND destination.deleted_at IS NULL
            AND destination.is_active = TRUE
            AND source.branch_id <> destination.branch_id
            AND ($4::int IS NULL OR employee.employee_id IS NOT NULL)
            AND summary.line_count > 0
            AND summary.line_count = summary.valid_line_count
       ),
       inserted_ticket AS (
         INSERT INTO inventory_transfer_ticket (
           transfer_code, from_branch_id, to_branch_id, created_by_id,
           from_branch_name_snapshot, to_branch_name_snapshot, transfer_status, note
         )
         SELECT $1, context.from_branch_id, context.to_branch_id,
                context.employee_id, context.from_branch_name,
                context.to_branch_name, 'pending', NULLIF($5::text, '')
           FROM eligible_context context
         RETURNING transfer_id, transfer_code, from_branch_id, to_branch_id,
                   created_by_id, received_by_id, from_branch_name_snapshot,
                   to_branch_name_snapshot, transfer_status, dispatched_at,
                   received_at, note, created_at, updated_at
       ),
       inserted_details AS (
         INSERT INTO inventory_transfer_detail (transfer_id, batch_id, quantity)
         SELECT ticket.transfer_id, detail.batch_id, detail.quantity
           FROM input_details detail
           JOIN eligible_batches batch ON batch.batch_id = detail.batch_id
           CROSS JOIN inserted_ticket ticket
         RETURNING transfer_detail_id, transfer_id, batch_id, quantity
       )
       SELECT ticket.transfer_id AS "transferId",
              ticket.transfer_code AS "transferCode",
              ticket.from_branch_id AS "fromBranchId",
              ticket.from_branch_name_snapshot AS "fromBranchName",
              ticket.to_branch_id AS "toBranchId",
              ticket.to_branch_name_snapshot AS "toBranchName",
              ticket.created_by_id AS "createdById",
              ticket.received_by_id AS "receivedById",
              ticket.transfer_status AS "transferStatus",
              ticket.dispatched_at AS "dispatchedAt",
              ticket.received_at AS "receivedAt",
              ticket.note,
              ticket.created_at AS "createdAt",
              ticket.updated_at AS "updatedAt",
              (SELECT COUNT(*)::int
                 FROM inserted_details detail
                WHERE detail.transfer_id = ticket.transfer_id) AS "detailCount"
         FROM inserted_ticket ticket`,
      [
        transferCode,
        input.fromBranchId,
        input.toBranchId,
        employeeId,
        input.note ?? null,
        JSON.stringify(details),
      ],
    );
    const ticket = result.rows[0];
    if (!ticket) {
      throw new BadRequestException(
        'Không thể tạo phiếu điều chuyển: chi nhánh hoặc một lô không hợp lệ, hết hạn hoặc không đủ tồn.',
      );
    }
    return ticket;
  }

  private async updatePendingTicket(id: number, input: CreateTransferTicketDto) {
    await this.database.transaction(async database => {
      const ticketResult = await database.query(
        `SELECT transfer_status AS "transferStatus"
           FROM inventory_transfer_ticket
          WHERE transfer_id = $1
          FOR UPDATE`,
        [id],
      );
      if (!ticketResult.rows[0]) {
        throw new NotFoundException('Inventory transfer ticket not found');
      }
      if (ticketResult.rows[0].transferStatus !== 'pending') {
        throw new BadRequestException(
          'Chỉ có thể chỉnh sửa phiếu điều chuyển đang chờ xuất kho.',
        );
      }

      const details = input.details.map(detail => ({
        batchId: detail.batchId,
        quantity: detail.quantity,
      }));
      const batchValidation = await database.query(
        `WITH input_details AS (
           SELECT (line.value ->> 'batchId')::int AS batch_id,
                  (line.value ->> 'quantity')::numeric AS quantity
             FROM jsonb_array_elements($2::jsonb) AS line(value)
         ),
         valid_context AS (
           SELECT source.branch_id AS from_branch_id,
                  destination.branch_id AS to_branch_id
             FROM branch source
             JOIN branch destination ON destination.branch_id = $3
            WHERE source.branch_id = $4
              AND source.deleted_at IS NULL
              AND source.is_active = TRUE
              AND destination.deleted_at IS NULL
              AND destination.is_active = TRUE
              AND source.branch_id <> destination.branch_id
         ),
         eligible_batches AS MATERIALIZED (
           SELECT batch.batch_id
             FROM inventory_batch batch
             JOIN input_details detail ON detail.batch_id = batch.batch_id
             CROSS JOIN valid_context context
            WHERE batch.branch_id = context.from_branch_id
              AND batch.deleted_at IS NULL
              AND batch.processing_status = 'active'
              AND batch.expiry_date >= CURRENT_DATE
              AND batch.remaining_quantity >= detail.quantity
            ORDER BY batch.batch_id
            FOR UPDATE OF batch
         )
         SELECT (SELECT COUNT(*) FROM input_details) AS "lineCount",
                (SELECT COUNT(*) FROM eligible_batches) AS "validLineCount",
                EXISTS (SELECT 1 FROM valid_context) AS "validBranches"`,
        [
          id,
          JSON.stringify(details),
          input.toBranchId,
          input.fromBranchId,
        ],
      );
      const validation = batchValidation.rows[0];
      if (
        !validation
        || validation.validBranches !== true
        || Number(validation.lineCount) < 1
        || Number(validation.lineCount) !== Number(validation.validLineCount)
      ) {
        throw new BadRequestException(
          'Không thể cập nhật phiếu: chi nhánh hoặc một lô không hợp lệ, hết hạn hoặc không đủ tồn.',
        );
      }

      await database.query(
        `DELETE FROM inventory_transfer_detail WHERE transfer_id = $1`,
        [id],
      );
      await database.query(
        `INSERT INTO inventory_transfer_detail (transfer_id, batch_id, quantity)
         SELECT $1, (line.value ->> 'batchId')::int,
                (line.value ->> 'quantity')::numeric
           FROM jsonb_array_elements($2::jsonb) AS line(value)`,
        [id, JSON.stringify(details)],
      );
      await database.query(
        `UPDATE inventory_transfer_ticket ticket
            SET from_branch_id = $2,
                to_branch_id = $3,
                from_branch_name_snapshot = source.branch_name,
                to_branch_name_snapshot = destination.branch_name,
                note = NULLIF($4::text, ''),
                updated_at = CURRENT_TIMESTAMP
           FROM branch source, branch destination
          WHERE ticket.transfer_id = $1
            AND ticket.transfer_status = 'pending'
            AND source.branch_id = $2
            AND destination.branch_id = $3`,
        [id, input.fromBranchId, input.toBranchId, input.note ?? null],
      );
    });
    return this.getTicketById(id);
  }

  async cancelTicket(id: number) {
    const result = await this.database.query(
      `WITH target_ticket AS MATERIALIZED (
         SELECT ticket.transfer_id, ticket.from_branch_id,
                ticket.transfer_status
           FROM inventory_transfer_ticket ticket
          WHERE ticket.transfer_id = $1
            AND ticket.transfer_status IN ('pending', 'inTransit')
          FOR UPDATE
       ),
       locked_details AS MATERIALIZED (
         SELECT detail.batch_id, detail.quantity,
                batch.remaining_quantity, batch.expiry_date
           FROM target_ticket ticket
           JOIN inventory_transfer_detail detail
             ON detail.transfer_id = ticket.transfer_id
           JOIN inventory_batch batch
             ON batch.batch_id = detail.batch_id
            AND batch.branch_id = ticket.from_branch_id
            AND batch.deleted_at IS NULL
          ORDER BY batch.batch_id
          FOR UPDATE OF batch
       ),
       detail_summary AS (
         SELECT COUNT(detail.transfer_detail_id) AS line_count,
                COUNT(locked.batch_id) AS valid_line_count
           FROM target_ticket ticket
           JOIN inventory_transfer_detail detail
             ON detail.transfer_id = ticket.transfer_id
           LEFT JOIN locked_details locked ON locked.batch_id = detail.batch_id
       ),
       eligible_ticket AS (
         SELECT ticket.transfer_id, ticket.transfer_status
           FROM target_ticket ticket
           CROSS JOIN detail_summary summary
          WHERE summary.line_count > 0
            AND summary.line_count = summary.valid_line_count
       ),
       restored_batches AS (
         UPDATE inventory_batch batch
            SET remaining_quantity = batch.remaining_quantity + detail.quantity,
                processing_status = CASE
                  WHEN batch.expiry_date < CURRENT_DATE THEN 'expired'
                  ELSE 'active'
                END
           FROM locked_details detail
           JOIN eligible_ticket ticket ON ticket.transfer_status = 'inTransit'
          WHERE batch.batch_id = detail.batch_id
         RETURNING batch.batch_id
       ),
       cancelled_ticket AS (
         UPDATE inventory_transfer_ticket ticket
            SET transfer_status = 'cancelled',
                updated_at = CURRENT_TIMESTAMP
           FROM eligible_ticket eligible
          WHERE ticket.transfer_id = eligible.transfer_id
            AND (
              eligible.transfer_status = 'pending'
              OR (SELECT COUNT(*) FROM restored_batches) =
                 (SELECT line_count FROM detail_summary)
            )
         RETURNING ticket.transfer_id
       )
       SELECT transfer_id AS "transferId" FROM cancelled_ticket`,
      [id],
    );
    if (!result.rows[0]) {
      throw new BadRequestException(
        'Chỉ có thể hủy phiếu đang chờ xuất hoặc đang vận chuyển; tồn kho nguồn phải khôi phục được.',
      );
    }
    return this.getTicketById(id);
  }

  async dispatchTicket(id: number) {
    const result = await this.database.query(
      `WITH target_ticket AS MATERIALIZED (
         SELECT ticket.transfer_id, ticket.from_branch_id
           FROM inventory_transfer_ticket ticket
          WHERE ticket.transfer_id = $1
            AND ticket.transfer_status = 'pending'
          FOR UPDATE
       ),
       locked_batches AS MATERIALIZED (
         SELECT batch.batch_id, batch.remaining_quantity, batch.expiry_date,
                detail.quantity
           FROM target_ticket ticket
           JOIN inventory_transfer_detail detail
             ON detail.transfer_id = ticket.transfer_id
           JOIN inventory_batch batch
             ON batch.batch_id = detail.batch_id
            AND batch.branch_id = ticket.from_branch_id
            AND batch.deleted_at IS NULL
            AND batch.processing_status = 'active'
            AND batch.expiry_date >= CURRENT_DATE
            AND batch.remaining_quantity >= detail.quantity
          ORDER BY batch.expiry_date, batch.batch_id
          FOR UPDATE OF batch
       ),
       detail_summary AS (
         SELECT COUNT(detail.transfer_detail_id) AS line_count,
                COUNT(locked.batch_id) AS valid_line_count
           FROM target_ticket ticket
           JOIN inventory_transfer_detail detail
             ON detail.transfer_id = ticket.transfer_id
           LEFT JOIN locked_batches locked ON locked.batch_id = detail.batch_id
       ),
       eligible_ticket AS (
         SELECT ticket.transfer_id, ticket.from_branch_id
           FROM target_ticket ticket
           CROSS JOIN detail_summary summary
          WHERE summary.line_count > 0
            AND summary.line_count = summary.valid_line_count
       ),
       updated_batches AS (
         UPDATE inventory_batch batch
            SET remaining_quantity = batch.remaining_quantity - locked.quantity,
                processing_status = CASE
                  WHEN batch.remaining_quantity - locked.quantity = 0 THEN 'depleted'
                  ELSE 'active'
                END
           FROM locked_batches locked
           JOIN eligible_ticket ticket ON TRUE
          WHERE batch.batch_id = locked.batch_id
            AND batch.branch_id = ticket.from_branch_id
         RETURNING batch.batch_id
       ),
       updated_ticket AS (
         UPDATE inventory_transfer_ticket ticket
            SET transfer_status = 'inTransit',
                dispatched_at = CURRENT_TIMESTAMP
           FROM eligible_ticket eligible
          WHERE ticket.transfer_id = eligible.transfer_id
            AND (SELECT COUNT(*) FROM updated_batches) =
                (SELECT line_count FROM detail_summary)
         RETURNING ticket.transfer_id, ticket.transfer_code,
                   ticket.from_branch_id, ticket.to_branch_id,
                   ticket.created_by_id, ticket.received_by_id,
                   ticket.from_branch_name_snapshot, ticket.to_branch_name_snapshot,
                   ticket.transfer_status, ticket.dispatched_at,
                   ticket.received_at, ticket.note, ticket.created_at, ticket.updated_at
       )
       SELECT ticket.transfer_id AS "transferId",
              ticket.transfer_code AS "transferCode",
              ticket.from_branch_id AS "fromBranchId",
              ticket.from_branch_name_snapshot AS "fromBranchName",
              ticket.to_branch_id AS "toBranchId",
              ticket.to_branch_name_snapshot AS "toBranchName",
              ticket.created_by_id AS "createdById",
              ticket.received_by_id AS "receivedById",
              ticket.transfer_status AS "transferStatus",
              ticket.dispatched_at AS "dispatchedAt",
              ticket.received_at AS "receivedAt",
              ticket.note,
              ticket.created_at AS "createdAt",
              ticket.updated_at AS "updatedAt"
         FROM updated_ticket ticket`,
      [id],
    );
    const ticket = result.rows[0];
    if (!ticket) {
      throw new BadRequestException(
        'Không thể xuất phiếu điều chuyển: phiếu không ở trạng thái chờ hoặc lô không đủ tồn.',
      );
    }
    return ticket;
  }

  async receiveTicket(
    id: number,
    employeeId: number | null,
    destinationBranchId?: number,
  ) {
    return this.database.transaction(async database => {
      const result = await database.query(
      `WITH target_ticket AS MATERIALIZED (
         SELECT ticket.transfer_id, ticket.from_branch_id, ticket.to_branch_id
           FROM inventory_transfer_ticket ticket
          WHERE ticket.transfer_id = $1
            AND ticket.transfer_status = 'inTransit'
            AND ($3::int IS NULL OR ticket.to_branch_id = $3)
          FOR UPDATE
       ),
       detail_batches AS MATERIALIZED (
         SELECT detail.transfer_detail_id, detail.batch_id, detail.quantity,
                batch.item_type, batch.product_id, batch.ingredient_id,
                batch.item_name_snapshot, batch.item_unit_snapshot,
                batch.manufactured_date, batch.expiry_date, batch.unit_cost
           FROM target_ticket ticket
           JOIN inventory_transfer_detail detail
             ON detail.transfer_id = ticket.transfer_id
           JOIN inventory_batch batch
             ON batch.batch_id = detail.batch_id
            AND batch.branch_id = ticket.from_branch_id
          ORDER BY detail.transfer_detail_id
       ),
       detail_summary AS (
         SELECT COUNT(detail.transfer_detail_id) AS line_count,
                COUNT(batch.transfer_detail_id) AS valid_line_count
           FROM target_ticket ticket
           JOIN inventory_transfer_detail detail
             ON detail.transfer_id = ticket.transfer_id
           LEFT JOIN detail_batches batch
             ON batch.transfer_detail_id = detail.transfer_detail_id
       ),
       eligible_ticket AS (
         SELECT ticket.transfer_id, ticket.to_branch_id
           FROM target_ticket ticket
           CROSS JOIN detail_summary summary
          WHERE summary.line_count > 0
            AND summary.line_count = summary.valid_line_count
       ),
       inserted_store_batches AS (
         INSERT INTO inventory_batch (
           batch_code, branch_id, ticket_id, source_transfer_detail_id,
           item_type, product_id, ingredient_id, item_name_snapshot,
           item_unit_snapshot, quantity, remaining_quantity, import_date,
           manufactured_date, expiry_date, unit_cost, processing_status
         )
         SELECT 'LOT-TF-' || ticket.transfer_id::text || '-' || detail.transfer_detail_id::text,
                ticket.to_branch_id, NULL, detail.transfer_detail_id,
                detail.item_type, detail.product_id, detail.ingredient_id,
                detail.item_name_snapshot, detail.item_unit_snapshot,
                detail.quantity, detail.quantity, CURRENT_DATE,
                detail.manufactured_date, detail.expiry_date, detail.unit_cost,
                CASE WHEN detail.expiry_date < CURRENT_DATE THEN 'expired' ELSE 'active' END
           FROM eligible_ticket ticket
           JOIN detail_batches detail ON TRUE
         RETURNING batch_id
       ),
       updated_ticket AS (
         UPDATE inventory_transfer_ticket ticket
            SET transfer_status = 'completed',
                received_at = CURRENT_TIMESTAMP,
                received_by_id = $2
           FROM eligible_ticket eligible
          WHERE ticket.transfer_id = eligible.transfer_id
            AND (SELECT COUNT(*) FROM inserted_store_batches) =
                (SELECT line_count FROM detail_summary)
         RETURNING ticket.transfer_id, ticket.transfer_code,
                   ticket.from_branch_id, ticket.to_branch_id,
                   ticket.created_by_id, ticket.received_by_id,
                   ticket.from_branch_name_snapshot, ticket.to_branch_name_snapshot,
                   ticket.transfer_status, ticket.dispatched_at,
                   ticket.received_at, ticket.note, ticket.created_at, ticket.updated_at
       )
       SELECT ticket.transfer_id AS "transferId",
              ticket.transfer_code AS "transferCode",
              ticket.from_branch_id AS "fromBranchId",
              ticket.from_branch_name_snapshot AS "fromBranchName",
              ticket.to_branch_id AS "toBranchId",
              ticket.to_branch_name_snapshot AS "toBranchName",
              ticket.created_by_id AS "createdById",
              ticket.received_by_id AS "receivedById",
              ticket.transfer_status AS "transferStatus",
              ticket.dispatched_at AS "dispatchedAt",
              ticket.received_at AS "receivedAt",
              ticket.note,
              ticket.created_at AS "createdAt",
              ticket.updated_at AS "updatedAt"
         FROM updated_ticket ticket`,
      [id, employeeId, destinationBranchId ?? null],
    );
      const ticket = result.rows[0];
      if (!ticket) {
        throw new BadRequestException(
          'Không thể nhận phiếu điều chuyển: phiếu không ở trạng thái đang vận chuyển hoặc dữ liệu lô không hợp lệ.',
        );
      }
      return ticket;
    });
  }
}
