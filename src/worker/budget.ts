import { DAILY_LIMIT } from './limits';

const createBudget = `
  CREATE TABLE IF NOT EXISTS budget (
    id INTEGER PRIMARY KEY,
    day TEXT,
    used INTEGER
  )
`;

const reserveTurn = `
  INSERT INTO budget VALUES (1, ?, 1)
  ON CONFLICT(id) DO UPDATE SET
    day = excluded.day,
    used = CASE WHEN budget.day = excluded.day THEN budget.used + 1 ELSE 1 END
  WHERE budget.day <> excluded.day OR budget.used < ?
  RETURNING used
`;

// One global Durable Object owns the row. The reservation and limit check must stay atomic.
interface BudgetSql {
  exec(query: string, ...bindings: (string | number)[]): { toArray(): unknown[] };
}

export class Budget {
  private readonly db: BudgetSql;

  constructor(state: { storage: { sql: BudgetSql } }) {
    this.db = state.storage.sql;
    this.db.exec(createBudget);
  }

  fetch(): Response {
    const utcDay = new Date().toISOString().slice(0, 10);
    const rows = this.db.exec(reserveTurn, utcDay, DAILY_LIMIT).toArray();
    return new Response(null, { status: rows.length > 0 ? 204 : 429 });
  }
}
