// EmDash 1.7's published revision pointer, never the draft revision.
// D1's default binding reads the primary. Do not use an unconstrained replica here.
export async function livePostRevision(db: D1Database, slug: string): Promise<string | null> {
  const revision = await db.prepare(
    "SELECT live_revision_id FROM ec_posts WHERE slug = ? AND locale = 'en' AND status = 'published' AND deleted_at IS NULL"
  ).bind(slug).first<string>("live_revision_id");
  return revision && /^[0-9A-Z]{26}$/.test(revision) ? revision : null;
}
