import type { QueryResult, QueryResultRow } from 'pg';

export interface DatabaseClient {
  query<T extends QueryResultRow = QueryResultRow>(
    text: string,
    params?: unknown[],
  ): Promise<QueryResult<T>>;
}

export interface TransactionalDatabaseClient extends DatabaseClient {
  transaction<T>(callback: (database: DatabaseClient) => Promise<T>): Promise<T>;
}
