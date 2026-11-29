import { Inject, Injectable } from '@nestjs/common';
import { DATABASE } from '../../database/database.module.js';
import type { DatabaseClient } from '../../database/database.types.js';

@Injectable()
export class Category {
  category_id!: number;
  category_code!: string;
  category_name!: string;
  created_at!: Date | string;
  updated_at!: Date | string;
  deleted_at!: Date | string | null;

  constructor(@Inject(DATABASE) private readonly database: DatabaseClient) {}

  async findCategories() {
    const result = await this.database.query(
      `SELECT category_id AS "categoryId",
              category_code AS "categoryCode",
              category_name AS "categoryName",
              created_at AS "createdAt",
              updated_at AS "updatedAt"
         FROM category
        WHERE deleted_at IS NULL
        ORDER BY category_name`,
    );
    return result.rows;
  }
}
