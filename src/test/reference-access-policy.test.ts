import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

// Evaluate the actual migration's policy predicates with role/module fixtures.
// This tests access behavior, not a duplicate frontend permission implementation.
const sql = readFileSync('drizzle/migrations/0002_restrict_reference_reads_to_staff_permissions.sql', 'utf8');
function allowed(table: string, roles: string[], modules: string[]): boolean {
  const statement = sql.split(';').find(part => part.includes(`ON public.${table} `));
  if (!statement) throw new Error(`Missing policy for ${table}`);
  const match = statement.match(/USING\s*\((.*)\)\s*$/s);
  if (!match) throw new Error('Missing policy predicate');
  const expression = match[1]
    .replace(/public\.has_role\(auth\.uid\(\),\s*'([^']+)'\)/g, (_, role) => String(roles.includes(role) || roles.includes('super_admin')))
    .replace(/public\.has_module_permission\(auth\.uid\(\),\s*'([^']+)'\)/g, (_, module) => String(modules.includes(module)))
    .replace(/\bOR\b/g, '||')
    .replace(/\bAND\b/g, '&&');
  if (!/^[\s()truefals&|]+$/.test(expression)) throw new Error('Unsupported policy expression');
  return Boolean(Function(`return (${expression});`)());
}

describe('Assigned staff and matching permissions protect reference records', () => {
  for (const [table, module] of [['models', 'Machine Data'], ['company_info', 'Setting'], ['expense_categories', 'Expense / Income']]) {
    it(`${table} requires both a staff role and its module, with admin exceptions`, () => {
      expect(allowed(table, [], [])).toBe(false);
      expect(allowed(table, [], [module])).toBe(false);
      expect(allowed(table, ['user'], [])).toBe(false);
      expect(allowed(table, ['user'], [module])).toBe(true);
      expect(allowed(table, ['admin'], [])).toBe(true);
      expect(allowed(table, ['super_admin'], [])).toBe(true);
    });
  }
});
