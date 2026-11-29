import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Inject,
  NotFoundException,
  Param,
  Patch,
  ParseIntPipe,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { DATABASE } from '../../database/database.module.js';
import type { DatabaseClient, TransactionalDatabaseClient } from '../../database/database.types.js';
import { Authorize } from '../../common/decorators/authorize.decorator.js';
import {
  getAdminIdentity,
  type AuthenticatedRequest,
} from '../inventory/inventory-auth.js';

type CounterInventoryAuditTicketInput = {
  branchId: number;
  note?: string | null;
  details: Array<{
    counterId: number;
    physicalQuantity?: number | null;
  }>;
};

@Controller('counter-inventory')
export class CounterInventoryAuditTicketEntity {
  ticket_id!: number;
  ticket_code!: string;
  branch_id!: number;
  audit_time!: Date | string;
  employee_id!: number | null;
  confirmed_by_id!: number | null;
  note!: string | null;
  processing_status!: 'draft' | 'pending' | 'completed' | 'cancelled';
  created_at!: Date | string;
  updated_at!: Date | string;

  constructor(
    @Inject(DATABASE) private readonly database: TransactionalDatabaseClient,
  ) {}

  @Get('audit-tickets')
  @Authorize('ADMIN', 'MANAGER')
  getAuditTickets(
    @Query('branchId') branchId: string | undefined,
    @Req() request: AuthenticatedRequest,
  ) {
    const identity = getAdminIdentity(request);
    if (identity.roleCode === 'MANAGER') return this.findTickets(identity.branchId);
    if (branchId === undefined) return this.findTickets();
    const parsedBranchId = Number(branchId);
    if (!Number.isInteger(parsedBranchId) || parsedBranchId < 1) {
      throw new BadRequestException('branchId must be a positive integer.');
    }
    return this.findTickets(parsedBranchId);
  }

  @Get('audit-tickets/:id')
  @Authorize('ADMIN', 'MANAGER')
  getAuditTicketRoute(
    @Param('id', ParseIntPipe) id: number,
    @Req() request: AuthenticatedRequest,
  ) {
    const identity = getAdminIdentity(request);
    return this.getTicketById(
      id,
      identity.roleCode === 'MANAGER' ? identity.branchId : undefined,
    );
  }

  @Post('audit-tickets')
  @Authorize('ADMIN', 'MANAGER')
  postAuditTicket(
    @Body() input: unknown,
    @Req() request: AuthenticatedRequest,
  ) {
    const identity = getAdminIdentity(request);
    const scopedInput = identity.roleCode === 'MANAGER'
      ? { ...this.asRecord(input, ['branchId', 'note', 'details']), branchId: identity.branchId }
      : input;
    return this.createTicket(scopedInput, identity.employeeId);
  }

  @Patch('audit-tickets/:id')
  @Authorize('ADMIN', 'MANAGER')
  patchAuditTicket(
    @Param('id', ParseIntPipe) id: number,
    @Body() input: unknown,
    @Req() request: AuthenticatedRequest,
  ) {
    const identity = getAdminIdentity(request);
    const scopedInput = identity.roleCode === 'MANAGER'
      ? { ...this.asRecord(input, ['branchId', 'note', 'details']), branchId: identity.branchId }
      : input;
    return this.updateTicket(scopedInput, id);
  }

  @Post('audit-tickets/:id/confirm')
  @Authorize('ADMIN', 'MANAGER')
  confirmAuditTicketRoute(
    @Param('id', ParseIntPipe) id: number,
    @Req() request: AuthenticatedRequest,
  ) {
    const identity = getAdminIdentity(request);
    return this.confirmTicket(
      id,
      identity.employeeId,
      identity.roleCode === 'MANAGER' ? identity.branchId : undefined,
    );
  }

  @Post('audit-tickets/:id/cancel')
  @Authorize('ADMIN', 'MANAGER')
  cancelAuditTicketRoute(
    @Param('id', ParseIntPipe) id: number,
    @Req() request: AuthenticatedRequest,
  ) {
    const identity = getAdminIdentity(request);
    return this.cancelTicket(
      id,
      identity.roleCode === 'MANAGER' ? identity.branchId : undefined,
    );
  }

  async findTickets(branchId?: number) {
    const result = await this.database.query(
      `SELECT ticket.ticket_id AS "ticketId",
              ticket.ticket_code AS "ticketCode",
              ticket.branch_id AS "branchId",
              branch.branch_name AS "branchName",
              ticket.audit_time AS "auditTime",
              ticket.employee_id AS "employeeId",
              ticket.confirmed_by_id AS "confirmedById",
              ticket.note,
              ticket.processing_status AS "processingStatus",
              COUNT(detail.detail_id)::int AS "detailCount",
              ticket.created_at AS "createdAt",
              ticket.updated_at AS "updatedAt"
         FROM counter_inventory_audit_ticket ticket
         JOIN branch ON branch.branch_id = ticket.branch_id
         LEFT JOIN counter_inventory_audit_detail detail
           ON detail.ticket_id = ticket.ticket_id
        WHERE ($1::int IS NULL OR ticket.branch_id = $1)
        GROUP BY ticket.ticket_id, branch.branch_name
        ORDER BY ticket.audit_time DESC, ticket.ticket_id DESC`,
      [branchId ?? null],
    );
    return result.rows;
  }

  async getTicketById(
    id: number,
    branchId?: number | null,
    database: DatabaseClient = this.database,
  ) {
    const result = await database.query(
      `SELECT ticket.ticket_id AS "ticketId",
              ticket.ticket_code AS "ticketCode",
              ticket.branch_id AS "branchId",
              branch.branch_name AS "branchName",
              ticket.audit_time AS "auditTime",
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
                    'counterId', detail.counter_id,
                    'batchCode', counter.batch_code,
                    'itemName', detail.item_name_snapshot,
                    'unit', detail.item_unit_snapshot,
                    'bookQuantity', detail.book_quantity,
                    'physicalQuantity', detail.physical_quantity,
                    'differenceQuantity', detail.difference_quantity
                  ) ORDER BY detail.detail_id
                ) FILTER (WHERE detail.detail_id IS NOT NULL),
                '[]'::jsonb
              ) AS details
         FROM counter_inventory_audit_ticket ticket
         JOIN branch ON branch.branch_id = ticket.branch_id
         LEFT JOIN counter_inventory_audit_detail detail
           ON detail.ticket_id = ticket.ticket_id
         LEFT JOIN counter_inventory counter
           ON counter.counter_id = detail.counter_id
        WHERE ticket.ticket_id = $1
          AND ($2::int IS NULL OR ticket.branch_id = $2)
        GROUP BY ticket.ticket_id, branch.branch_name`,
      [id, branchId ?? null],
    );
    const ticket = result.rows[0];
    if (!ticket) throw new NotFoundException('Counter inventory audit ticket not found');
    return ticket;
  }

  async createTicket(value: unknown, employeeId: number | null) {
    const input = this.parseTicketInput(value);
    return this.database.transaction(async database => {
      const inputDetails = input.details.map(detail => ({
        counterId: detail.counterId,
        physicalQuantity: detail.physicalQuantity,
      }));
      const locked = await database.query(
        `SELECT counter.counter_id AS "counterId",
                counter.remaining_quantity AS "bookQuantity",
                counter.exported_quantity AS "exportedQuantity",
                batch.item_name_snapshot AS "itemName",
                batch.item_unit_snapshot AS unit
           FROM counter_inventory counter
           JOIN inventory_batch batch ON batch.batch_id = counter.source_batch_id
          WHERE counter.branch_id = $1
            AND counter.status <> 'DISPOSED'
            AND counter.counter_id = ANY($2::int[])
          ORDER BY counter.counter_id
          FOR UPDATE OF counter`,
        [input.branchId, inputDetails.map(detail => detail.counterId)],
      );
      if (locked.rows.length !== inputDetails.length) {
        throw new BadRequestException(
          'Không thể tạo phiếu: một hoặc nhiều lô quầy không tồn tại trong chi nhánh.',
        );
      }

      const lockedById = new Map(locked.rows.map(row => [Number(row.counterId), row]));
      for (const detail of inputDetails) {
        const batch = lockedById.get(detail.counterId);
        if (
          !batch
          || (detail.physicalQuantity != null
            && detail.physicalQuantity > Number(batch.exportedQuantity))
        ) {
          throw new BadRequestException(
            'Số lượng thực tế không được vượt quá số lượng đã cấp ra quầy.',
          );
        }
      }

      const ticketResult = await database.query(
        `INSERT INTO counter_inventory_audit_ticket (
           ticket_code, branch_id, employee_id, note, processing_status
         )
         SELECT $1, branch.branch_id, $3, NULLIF($4::text, ''), 'draft'
           FROM branch
          WHERE branch.branch_id = $2
            AND branch.deleted_at IS NULL
            AND branch.is_active = TRUE
         RETURNING ticket_id AS "ticketId"`,
        [`CAUD-${randomUUID()}`, input.branchId, employeeId, input.note ?? null],
      );
      const ticketId = ticketResult.rows[0]?.ticketId;
      if (ticketId === undefined) {
        throw new BadRequestException('Không tìm thấy chi nhánh đang hoạt động.');
      }

      for (const detail of inputDetails) {
        const batch = lockedById.get(detail.counterId);
        if (!batch) continue;
        await database.query(
          `INSERT INTO counter_inventory_audit_detail (
             ticket_id, counter_id, item_name_snapshot, item_unit_snapshot,
             book_quantity, physical_quantity
           ) VALUES ($1, $2, $3, $4, $5, $6)`,
          [
            ticketId,
            detail.counterId,
            batch.itemName,
            batch.unit,
            batch.bookQuantity,
            detail.physicalQuantity,
          ],
        );
      }

      return this.getTicketById(Number(ticketId), input.branchId, database);
    });
  }

  async updateTicket(value: unknown, id: number) {
    const input = this.parseTicketInput(value);
    return this.database.transaction(async database => {
      const ticketResult = await database.query(
        `SELECT branch_id AS "branchId"
           FROM counter_inventory_audit_ticket
          WHERE ticket_id = $1
            AND processing_status = 'draft'
            AND branch_id = $2
          FOR UPDATE`,
        [id, input.branchId],
      );
      if (!ticketResult.rows[0]) {
        throw new NotFoundException('Không tìm thấy phiếu kiểm kê quầy nháp.');
      }

      const details = input.details.map(detail => ({
        counterId: detail.counterId,
        physicalQuantity: detail.physicalQuantity ?? null,
      }));
      const counterIds = details.map(detail => detail.counterId);
      if (new Set(counterIds).size !== counterIds.length) {
        throw new BadRequestException('Mỗi lô quầy chỉ được kiểm kê một lần trong một phiếu.');
      }
      const locked = await database.query(
        `SELECT counter.counter_id AS "counterId",
                counter.remaining_quantity AS "bookQuantity",
                counter.exported_quantity AS "exportedQuantity",
                batch.item_name_snapshot AS "itemName",
                batch.item_unit_snapshot AS unit
           FROM counter_inventory counter
           JOIN inventory_batch batch ON batch.batch_id = counter.source_batch_id
          WHERE counter.branch_id = $1
            AND counter.status <> 'DISPOSED'
            AND counter.counter_id = ANY($2::int[])
          ORDER BY counter.counter_id
          FOR UPDATE OF counter`,
        [input.branchId, counterIds],
      );
      const lockedById = new Map(locked.rows.map(row => [Number(row.counterId), row]));
      if (lockedById.size !== counterIds.length) {
        throw new BadRequestException('Một hoặc nhiều lô quầy không còn khả dụng.');
      }
      for (const detail of details) {
        const batch = lockedById.get(detail.counterId);
        if (
          !batch
          || (detail.physicalQuantity !== null
            && detail.physicalQuantity > Number(batch.exportedQuantity))
        ) {
          throw new BadRequestException(
            'Số lượng thực tế không được vượt quá số lượng đã cấp ra quầy.',
          );
        }
      }

      await database.query(
        `DELETE FROM counter_inventory_audit_detail WHERE ticket_id = $1`,
        [id],
      );
      for (const detail of details) {
        const batch = lockedById.get(detail.counterId);
        if (!batch) continue;
        await database.query(
          `INSERT INTO counter_inventory_audit_detail (
             ticket_id, counter_id, item_name_snapshot, item_unit_snapshot,
             book_quantity, physical_quantity
           ) VALUES ($1, $2, $3, $4, $5, $6)`,
          [
            id,
            detail.counterId,
            batch.itemName,
            batch.unit,
            batch.bookQuantity,
            detail.physicalQuantity,
          ],
        );
      }
      await database.query(
        `UPDATE counter_inventory_audit_ticket
            SET note = NULLIF($2::text, ''),
                updated_at = CURRENT_TIMESTAMP
          WHERE ticket_id = $1
            AND processing_status = 'draft'`,
        [id, input.note ?? null],
      );
      return this.getTicketById(id, input.branchId, database);
    });
  }

  async confirmTicket(id: number, employeeId: number | null, branchId?: number | null) {
    return this.database.transaction(async database => {
      const target = await database.query(
        `SELECT ticket_id AS "ticketId", branch_id AS "branchId"
           FROM counter_inventory_audit_ticket
          WHERE ticket_id = $1
            AND processing_status IN ('draft', 'pending')
            AND ($2::int IS NULL OR branch_id = $2)
          FOR UPDATE`,
        [id, branchId ?? null],
      );
      const ticket = target.rows[0];
      if (!ticket) {
        throw new NotFoundException('Không tìm thấy phiếu kiểm kê quầy đang chờ chốt.');
      }

      const details = await database.query(
        `SELECT detail.counter_id AS "counterId",
                detail.physical_quantity AS "physicalQuantity",
                detail.book_quantity AS "bookQuantity",
                counter.remaining_quantity AS "currentQuantity",
                counter.exported_quantity AS "exportedQuantity"
           FROM counter_inventory_audit_detail detail
           JOIN counter_inventory counter
             ON counter.counter_id = detail.counter_id
            AND counter.branch_id = $2
            AND counter.status <> 'DISPOSED'
          WHERE detail.ticket_id = $1
          ORDER BY counter.counter_id
          FOR UPDATE OF counter`,
        [id, ticket.branchId],
      );
      const count = await database.query(
        `SELECT COUNT(*)::int AS count
           FROM counter_inventory_audit_detail
          WHERE ticket_id = $1`,
        [id],
      );
      if (
        details.rows.length === 0
        || details.rows.length !== Number(count.rows[0]?.count)
        || details.rows.some(detail =>
          Number(detail.currentQuantity) !== Number(detail.bookQuantity)
          || detail.physicalQuantity == null
          || Number(detail.physicalQuantity) > Number(detail.exportedQuantity),
        )
      ) {
        throw new BadRequestException(
          'Không thể chốt phiếu vì lô quầy đã thay đổi hoặc số lượng thực tế không hợp lệ.',
        );
      }

      for (const detail of details.rows) {
        await database.query(
          `UPDATE counter_inventory
              SET remaining_quantity = $2,
                  status = CASE WHEN $2 = 0 THEN 'DEPLETED' ELSE 'ACTIVE' END,
                  updated_at = CURRENT_TIMESTAMP
            WHERE counter_id = $1`,
          [detail.counterId, detail.physicalQuantity],
        );
      }
      await database.query(
        `UPDATE counter_inventory_audit_ticket
            SET processing_status = 'completed',
                confirmed_by_id = $2,
                updated_at = CURRENT_TIMESTAMP
          WHERE ticket_id = $1`,
        [id, employeeId],
      );

      return this.getTicketById(id, branchId, database);
    });
  }

  async cancelTicket(id: number, branchId?: number | null) {
    const result = await this.database.query(
      `UPDATE counter_inventory_audit_ticket
          SET processing_status = 'cancelled',
              updated_at = CURRENT_TIMESTAMP
        WHERE ticket_id = $1
          AND processing_status IN ('draft', 'pending')
          AND ($2::int IS NULL OR branch_id = $2)
      RETURNING ticket_id AS "ticketId"`,
      [id, branchId ?? null],
    );
    if (!result.rows[0]) {
      throw new NotFoundException('Không tìm thấy phiếu kiểm kê quầy đang chờ hủy.');
    }
    return this.getTicketById(id, branchId);
  }

  private parseTicketInput(value: unknown): CounterInventoryAuditTicketInput {
    const input = this.asRecord(value, ['branchId', 'note', 'details']);
    const branchId = Number(input.branchId);
    if (!Number.isInteger(branchId) || branchId < 1) {
      throw new BadRequestException('branchId must be a positive integer.');
    }

    let note: string | null | undefined;
    if (input.note !== undefined && input.note !== null) {
      if (typeof input.note !== 'string') {
        throw new BadRequestException('note must be a string.');
      }
      note = input.note.trim();
      if (note.length > 2000) {
        throw new BadRequestException('note must be shorter than or equal to 2000 characters.');
      }
    } else {
      note = input.note;
    }

    if (!Array.isArray(input.details) || input.details.length < 1) {
      throw new BadRequestException('details must contain at least one item.');
    }
    const details = input.details.map((value, index) => {
      const detail = this.asRecord(value, ['counterId', 'physicalQuantity']);
      const counterId = Number(detail.counterId);
      if (!Number.isInteger(counterId) || counterId < 1) {
        throw new BadRequestException(`details[${index}].counterId must be a positive integer.`);
      }

      let physicalQuantity: number | null | undefined;
      if (detail.physicalQuantity === null || detail.physicalQuantity === undefined) {
        physicalQuantity = detail.physicalQuantity;
      } else {
        physicalQuantity = Number(detail.physicalQuantity);
        const [coefficient, exponent = '0'] = String(physicalQuantity)
          .toLowerCase()
          .split('e');
        const decimalPlaces = Math.max(
          0,
          (coefficient.split('.')[1]?.length ?? 0) - Number(exponent),
        );
        if (
          !Number.isFinite(physicalQuantity)
          || physicalQuantity < 0
          || decimalPlaces > 2
        ) {
          throw new BadRequestException(
            `details[${index}].physicalQuantity must be a non-negative number with at most 2 decimal places.`,
          );
        }
      }

      return { counterId, physicalQuantity };
    });
    const counterIds = details.map(detail => detail.counterId);
    if (new Set(counterIds).size !== counterIds.length) {
      throw new BadRequestException('Mỗi lô quầy chỉ được kiểm kê một lần trong một phiếu.');
    }

    return { branchId, note, details };
  }

  private asRecord(value: unknown, allowedProperties: string[]): Record<string, unknown> {
    if (typeof value !== 'object' || value === null || Array.isArray(value)) {
      throw new BadRequestException('Request value must be an object.');
    }
    const record = value as Record<string, unknown>;
    const unknownProperty = Object.keys(record).find(
      property => !allowedProperties.includes(property),
    );
    if (unknownProperty) {
      throw new BadRequestException(`property ${unknownProperty} should not exist.`);
    }
    return record;
  }
}
