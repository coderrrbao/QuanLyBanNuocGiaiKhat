import { NotFoundException } from '@nestjs/common';

export function requireRow<T>(rows: T[], entityName: string): T {
  const row = rows[0];
  if (!row) {
    throw new NotFoundException(`${entityName} not found`);
  }
  return row;
}
