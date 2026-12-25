/**
 * A PostgREST `or` filter matching rows where any column contains the text.
 *
 * The value is double-quoted: commas, dots, and brackets are filter syntax, so
 * an unquoted search for "Kebede, Mikael" was an invalid request that looked
 * like an empty result.
 */
export function containsFilter(columns: string[], text: string): string {
  const literal = text.replace(/[\\%_]/g, "\\$&");
  const quoted = `"%${literal.replace(/[\\"]/g, "\\$&")}%"`;
  return columns.map((column) => `${column}.ilike.${quoted}`).join(",");
}
