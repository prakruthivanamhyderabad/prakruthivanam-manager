import { createClient } from '@supabase/supabase-js'
const SUPABASE_URL = 'https://jsckpivqilcdqryvhuej.supabase.co'
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImpzY2twaXZxaWxjZHFyeXZodWVqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzc0ODE2NzEsImV4cCI6MjA5MzA1NzY3MX0.Bmzj82duzyba1WYMQ_EKDrnMd5VpV6aFeikk_zMzsJA'
export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)

// Supabase/PostgREST caps a single request at ~1000 rows by default —
// page through with .range() so large uploads don't get silently truncated.
// The first request asks for an exact count, then every remaining page is
// fetched in parallel instead of one-by-one, since sequential paging turns
// a 50,000-row table into 50 round-trips in a row.
export async function fetchAllRows(table, select, orderCol) {
  const PAGE = 1000
  const first = await supabase.from(table).select(select, { count: 'exact' }).order(orderCol).range(0, PAGE - 1)
  if (first.error || !first.data) return []
  const rows = first.data
  const total = first.count ?? rows.length
  if (total <= rows.length) return rows

  const ranges = []
  for (let from = PAGE; from < total; from += PAGE) ranges.push([from, Math.min(from + PAGE - 1, total - 1)])
  const rest = await Promise.all(ranges.map(([from, to]) =>
    supabase.from(table).select(select).order(orderCol).range(from, to).then(r => r.data || [])
  ))
  return rows.concat(...rest)
}
