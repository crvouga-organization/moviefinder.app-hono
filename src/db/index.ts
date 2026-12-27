import { Pool, type PoolClient } from 'pg'
import { PostgresDialect } from 'kysely'
import { APP_SCHEMA, SET_APP_SEARCH_PATH, assertAppScopedSql } from './schema'
import { requireRuntimeEnv } from '../runtime-env'

let pool: Pool | undefined

/** Every connection, including Better Auth's, uses the application schema. */
function getPool(): Pool {
  pool ??= new Pool({
    connectionString: requireRuntimeEnv('DATABASE_URL'),
    onConnect: async (client) => {
      await client.query(SET_APP_SEARCH_PATH)
    },
  })
  return pool
}

export function createAuthDatabase() {
  return {
    dialect: new PostgresDialect({ pool: getPool() }),
    type: 'postgres' as const,
  }
}

export async function query<T>(
  sql: string,
  params: unknown[] = [],
): Promise<T[]> {
  assertAppScopedSql(sql)
  const { rows } = await getPool().query(sql, params)
  return rows as T[]
}

export async function queryOne<T>(
  sql: string,
  params: unknown[] = [],
): Promise<T | null> {
  const rows = await query<T>(sql, params)
  return rows[0] ?? null
}

export async function execute(
  sql: string,
  params: unknown[] = [],
): Promise<void> {
  assertAppScopedSql(sql)
  await getPool().query(sql, params)
}

export async function withTransaction<T>(
  fn: (client: PoolClient) => Promise<T>,
): Promise<T> {
  const client = await getPool().connect()
  try {
    await client.query('BEGIN')
    const result = await fn(client)
    await client.query('COMMIT')
    return result
  } catch (err) {
    await client.query('ROLLBACK')
    throw err
  } finally {
    client.release()
  }
}

/** Run SQL on an open client; enforces app-schema-only policy. */
export async function clientQuery(
  client: PoolClient,
  sql: string,
  params: unknown[] = [],
) {
  assertAppScopedSql(sql)
  return client.query(sql, params)
}

export { APP_SCHEMA }
