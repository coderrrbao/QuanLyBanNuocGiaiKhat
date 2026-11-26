import {
  Global,
  Injectable,
  Module,
  OnModuleDestroy,
} from '@nestjs/common';
import pg, { type QueryResult, type QueryResultRow } from 'pg';
import environment from '../../config/environment.js';
import type {
  DatabaseClient,
  TransactionalDatabaseClient,
} from './database.types.js';

export const DATABASE = 'DATABASE';

const toCamelCase = (value: string) =>
  value.replace(/_([a-z0-9])/g, (_, character: string) =>
    character.toUpperCase(),
  );

@Injectable()
export class DatabaseService implements TransactionalDatabaseClient, OnModuleDestroy {
  private readonly pool = new pg.Pool({
    host: environment.database.host,
    port: environment.database.port,
    user: environment.database.user,
    password: environment.database.password,
    database: environment.database.name,
    max: 20,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 2_000,
  });

  constructor() {
    this.pool.on('connect', () => {
      console.log('Database connection established');
    });
    this.pool.on('error', (error) => {
      console.error(`Unexpected database pool error: ${error.message}`);
    });
  }

  async query<T extends QueryResultRow = QueryResultRow>(
    text: string,
    params?: unknown[],
  ): Promise<QueryResult<T>> {
    const result = await this.pool.query<T>(text, params);
    return this.normalizeResult(result);
  }

  async transaction<T>(
    callback: (database: DatabaseClient) => Promise<T>,
  ): Promise<T> {
    const client = await this.pool.connect();
    const database: DatabaseClient = {
      query: async <Row extends QueryResultRow = QueryResultRow>(
        text: string,
        params?: unknown[],
      ) => this.normalizeResult(await client.query<Row>(text, params)),
    };

    try {
      await client.query('BEGIN');
      const result = await callback(database);
      await client.query('COMMIT');
      return result;
    } catch (error) {
      try {
        await client.query('ROLLBACK');
      } catch (rollbackError) {
        throw new AggregateError(
          [error, rollbackError],
          'Database transaction failed and could not be rolled back.',
        );
      }
      throw error;
    } finally {
      client.release();
    }
  }

  private normalizeResult<T extends QueryResultRow>(
    result: QueryResult<T>,
  ): QueryResult<T> {
    return {
      ...result,
      rows: result.rows.map((row) => Object.fromEntries(
        Object.entries(row).map(([key, value]) => [toCamelCase(key), value]),
      )) as T[],
    };
  }

  async onModuleDestroy() {
    await this.pool.end();
  }
}

@Global()
@Module({
  providers: [
    DatabaseService,
    { provide: DATABASE, useExisting: DatabaseService },
  ],
  exports: [DATABASE],
})
export class DatabaseModule {}
