export async function list(ctx, { before, limit } = {}) {
  const lim = Math.min(Math.max(Math.floor(Number(limit)) || 10, 1), 50);
  const cursor = Number.isFinite(Number(before)) && Number(before) > 0
    ? Number(before) : Number.MAX_SAFE_INTEGER;
  const { rows } = await ctx.sql`
    SELECT id, name, secret, created_at,
      CASE WHEN secret = 0 THEN message ELSE NULL END AS message,
      CASE WHEN secret = 0 THEN reply ELSE NULL END AS reply
    FROM guestbook
    WHERE id < ${cursor}
    ORDER BY id DESC
    LIMIT ${lim + 1}`;
  const more = rows.length > lim;
  return { items: rows.slice(0, lim), more };
}

export async function all(ctx, { before, limit } = {}) {
  if (!ctx.owner) ctx.fail("ACCESS_DENIED", "관리자만 볼 수 있어요.");
  const lim = Math.min(Math.max(Math.floor(Number(limit)) || 50, 1), 100);
  const cursor = Number.isFinite(Number(before)) && Number(before) > 0
    ? Number(before) : Number.MAX_SAFE_INTEGER;
  const { rows } = await ctx.sql`
    SELECT id, name, message, secret, reply, created_at
    FROM guestbook
    WHERE id < ${cursor}
    ORDER BY id DESC
    LIMIT ${lim + 1}`;
  const more = rows.length > lim;
  return { items: rows.slice(0, lim), more };
}
