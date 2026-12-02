/** Lower-cases and strips accents so "Énergie" matches "energie". */
export function normalizeSearchText(text: string): string {
  return text.toLocaleLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').trim()
}

/** Normalized words of a filter query; empty for a blank query. */
export function toQueryWords(query: string): string[] {
  return normalizeSearchText(query).split(/\s+/).filter(Boolean)
}

/** Every query word appears somewhere in the name; always true for no words. */
export function matchesQueryWords(name: string, words: readonly string[]): boolean {
  const normalized = normalizeSearchText(name)
  return words.every((word) => normalized.includes(word))
}
