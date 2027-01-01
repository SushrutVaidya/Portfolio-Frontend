/**
 * Chapter register.
 *
 * The single source of truth for the page's structure, consumed by both the
 * navigation overlay and each section's own corner folio. Numbering used to be
 * hard-coded twice — once in the nav, once as a string literal in each section —
 * and it had already drifted by one on a previous build. Deriving both from this
 * array makes that class of bug impossible.
 *
 * The intro deliberately has no number. It's the cover, and a cover carries no
 * folio.
 */

export interface Chapter {
  /** Element id, and the anchor target. */
  id: string
  /** Two-digit folio, printed in mono. */
  index: string
  /** Set in the serif at display scale in the nav overlay. */
  title: string
  /** One line of mono beneath it — what the chapter actually contains. */
  note: string
}

export const chapters: readonly Chapter[] = [
  { id: 'work', index: '01', title: 'LogLens', note: 'structured logs, read from the terminal' },
  { id: 'platform', index: '02', title: 'Platform Engineering', note: 'orchestration, reliability, tooling' },
  { id: 'omnissiah', index: '03', title: 'Omnissiah', note: 'self-hosting on one small computer' },
  { id: 'portfolio-platform', index: '04', title: 'Portfolio Platform', note: 'this site, followed as a request' },
  { id: 'patent', index: '05', title: 'Patent', note: 'solar panels that follow the sun' },
  { id: 'forge', index: '06', title: 'Forge', note: 'experimental Java AI framework' },
  { id: 'stack', index: '07', title: 'Toolkit', note: 'all on one spool' },
  { id: 'contact', index: '08', title: 'Contact', note: 'one address' },
] as const

/** Folio lookup, so a section can't disagree with the nav about its number. */
export function folio(id: string): string {
  return chapters.find((c) => c.id === id)?.index ?? ''
}
