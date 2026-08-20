import { supabase } from '@/integrations/supabase/client';

/**
 * Fetch all rows from a Supabase table, paginating through results
 * to bypass the default 1000-row limit.
 */
export const fetchAllRows = async <T = Record<string, unknown>>(
  tableName: string,
  buildQuery: (base: ReturnType<typeof supabase.from>) => any,
  pageSize = 1000
): Promise<T[]> => {
  const allRows: T[] = [];
  let from = 0;

  while (true) {
    const base = supabase.from(tableName as any);
    const { data, error } = await buildQuery(base).range(from, from + pageSize - 1);

    if (error) {
      console.error(`Paginated fetch error on ${tableName}:`, error);
      break;
    }
    if (!data || data.length === 0) break;

    allRows.push(...(data as unknown as T[]));
    if (data.length < pageSize) break;
    from += pageSize;
  }

  return allRows;
};
