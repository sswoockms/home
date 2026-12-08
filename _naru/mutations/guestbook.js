export async function write(ctx, { name, message, secret, password } = {}) {
  const nm = String(name == null ? "" : name).trim();
  const msg = String(message == null ? "" : message).trim();
  if (!nm) ctx.fail("INVALID_REQUEST", "이름을 적어 주세요.");
  if (nm.length > 20) ctx.fail("INVALID_REQUEST", "이름은 20자까지예요.");
  if (!msg) ctx.fail("INVALID_REQUEST", "내용을 적어 주세요.");
  if (msg.length > 1000) ctx.fail("INVALID_REQUEST", "내용이 너무 길어요.");
  const isSecret = secret ? 1 : 0;
  let hash = null;
  if (isSecret) {
    if (!/^\d{4}$/.test(String(password == null ? "" : password)))
      ctx.fail("INVALID_REQUEST", "비밀번호는 숫자 4자리로 적어 주세요.");
    hash = await ctx.passwords.hash(String(password));
  }
  const { rows } = await ctx.sql`
    INSERT INTO guestbook (name, message, secret, password, reply, created_at)
    VALUES (${nm}, ${msg}, ${isSecret}, ${hash}, NULL, ${ctx.now})
    RETURNING id`;
  return rows[0].id;
}

export async function open(ctx, { id, password } = {}) {
  const idN = Math.floor(Number(id));
  if (!Number.isFinite(idN) || idN <= 0) ctx.fail("INVALID_REQUEST", "잘못된 요청이에요.");
  const [row] = (await ctx.sql`
    SELECT id, name, message, secret, password, reply FROM guestbook WHERE id = ${idN}`).rows;
  if (!row) ctx.fail("NOT_FOUND", "글이 없거나 지워졌어요.");
  if (row.secret) {
    if (!(await ctx.passwords.verify(String(password == null ? "" : password), row.password, `guestbook:${idN}`)))
      ctx.fail("ACCESS_DENIED", "비밀번호가 올바르지 않아요.");
  }
  return { id: row.id, name: row.name, message: row.message, reply: row.reply };
}

export async function reply(ctx, { id, text } = {}) {
  if (!ctx.owner) ctx.fail("ACCESS_DENIED", "관리자만 답글을 쓸 수 있어요.");
  const idN = Math.floor(Number(id));
  if (!Number.isFinite(idN) || idN <= 0) ctx.fail("INVALID_REQUEST", "잘못된 요청이에요.");
  const t = String(text == null ? "" : text).trim();
  await ctx.sql`UPDATE guestbook SET reply = ${t || null} WHERE id = ${idN}`;
}

export async function remove(ctx, { id } = {}) {
  if (!ctx.owner) ctx.fail("ACCESS_DENIED", "관리자만 지울 수 있어요.");
  const idN = Math.floor(Number(id));
  if (!Number.isFinite(idN) || idN <= 0) ctx.fail("INVALID_REQUEST", "잘못된 요청이에요.");
  await ctx.sql`DELETE FROM guestbook WHERE id = ${idN}`;
}
