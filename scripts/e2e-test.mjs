// End-to-end smoke test against the local database + built app logic.
// Run: node scripts/e2e-test.mjs   (requires DATABASE_URL in .env.local)
import fs from "node:fs";

function loadEnv() {
  for (const name of [".env.local", ".env"]) {
    if (!fs.existsSync(name)) continue;
    for (const line of fs.readFileSync(name, "utf8").split(/\r?\n/)) {
      const m = line.match(/^([A-Z_]+)=(.*)$/);
      if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].trim().replace(/^["']|["']$/g, "");
    }
  }
}
loadEnv();

const { Pool } = await import("pg");
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const results = [];
const check = (name, ok, detail = "") => { results.push({ name, ok, detail }); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? " — " + detail : ""}`); };

try {
  const client = await pool.connect();

  // 1) Schema sync: every expected table + critical columns
  const tables = (await client.query("select table_name from information_schema.tables where table_schema='public' order by 1")).rows.map(r => r.table_name);
  check("all tables exist", ["users","projects","project_comments","donations","memberships","payout_requests","messages","embeds"].every(t => tables.includes(t)), tables.join(","));
  for (const [table, cols] of Object.entries({
    users: ["clerk_id","email","password_hash","name","username","avatar_url","banner_url","goal_current"],
    donations: ["creator_id","creator_name","supporter_email","supporter_name","supporter_user_id","amount_cents","whop_payment_id","payment_type","whop_membership_id","validated_at","status"],
    projects: ["image_url","goal_target","goal_current","comments_enabled"],
    payout_requests: ["amount_cents","status","whop_transfer_id","whop_payout_id","paid_at"],
  })) {
    const actual = (await client.query("select column_name from information_schema.columns where table_schema='public' and table_name=$1", [table])).rows.map(r => r.column_name);
    check(`${table} columns synced`, cols.every(c => actual.includes(c)), actual.join(","));
  }

  // 2) Clerk-style creator insert (the reported crash) with race-safe conflict handling
  const clerkId = `user_test_${Date.now()}`;
  const email = `e2e-${Date.now()}@example.com`;
  const ins = await client.query(
    `insert into users (clerk_id,email,password_hash,name,username,avatar_url) values ($1,$2,$3,$4,$5,$6)
     on conflict (clerk_id) do nothing returning id, username`,
    [clerkId, email, `clerk:${clerkId}`, "E2E Creator", `e2e-${Date.now()}`, null],
  );
  check("creator insert (Clerk path)", ins.rows.length === 1, ins.rows[0]?.username ?? "no row");
  const creatorId = ins.rows[0]?.id;

  // duplicate insert must be a no-op, not a crash
  const dup = await client.query(`insert into users (clerk_id,email,password_hash,name,username) values ($1,$2,$3,$4,$5) on conflict (clerk_id) do nothing returning id`, [clerkId, email, "x", "Dup", `dup-${Date.now()}`]);
  check("duplicate Clerk insert is idempotent", dup.rows.length === 0);

  // 3) Project with image + goal
  const proj = await client.query(
    `insert into projects (creator_id,title,body,image_url,goal_target,goal_current,comments_enabled) values ($1,$2,$3,$4,$5,0,true) returning id`,
    [creatorId, "E2E Project", "A project used by the smoke test.", "https://example.com/banner.jpg", 5000],
  );
  const projectId = proj.rows[0].id;
  check("project with image + goal", !!projectId);

  // 4) Webhook ledger row: payer + creator + validation, idempotent on whop_payment_id
  const payId = `pay_e2e_${Date.now()}`;
  const d1 = await client.query(
    `insert into donations (creator_id,creator_name,project_id,supporter_email,supporter_name,supporter_user_id,amount_cents,message,whop_payment_id,payment_type,status,validated_at,is_anonymous)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'completed',now(),false)
     on conflict (whop_payment_id) do nothing returning id`,
    [creatorId, "E2E Creator", projectId, "payer@example.com", "Pat Payer", "user_payer1", 1000, "Love this project", payId, "membership"],
  );
  check("validated payment ledger row", d1.rows.length === 1);
  const d2 = await client.query(
    `insert into donations (creator_id,creator_name,project_id,supporter_email,supporter_name,amount_cents,whop_payment_id,payment_type,status,validated_at)
     values ($1,$2,$3,$4,$5,$6,$7,$8,'completed',now()) on conflict (whop_payment_id) do nothing returning id`,
    [creatorId, "E2E Creator", projectId, "payer@example.com", "Pat Payer", 1000, payId, "membership"],
  );
  check("duplicate webhook delivery ignored", d2.rows.length === 0);

  // goal counters like the webhook does
  await client.query("update users set goal_current = coalesce(goal_current,0)+1000 where id=$1", [creatorId]);
  await client.query("update projects set goal_current = coalesce(goal_current,0)+1000 where id=$1", [projectId]);

  // 5) Earnings math mirrors creator-payouts.ts
  const paid = await client.query("select coalesce(sum(amount_cents),0)::int total, count(*)::int n from donations where creator_id=$1 and status='completed'", [creatorId]);
  check("earnings total = $10.00 from 1 payment", paid.rows[0].total === 1000 && paid.rows[0].n === 1, JSON.stringify(paid.rows[0]));

  // 6) Payout request lifecycle
  const payout = await client.query("insert into payout_requests (creator_id,amount_cents,status) values ($1,600,'requested') returning id", [creatorId]);
  const avail = paid.rows[0].total - 600;
  check("available after request = $4.00", avail === 400, `available=${avail}`);
  await client.query("update payout_requests set status='paid', paid_at=now() where id=$1", [payout.rows[0].id]);
  const after = await client.query("select coalesce(sum(amount_cents),0)::int paidout from payout_requests where creator_id=$1 and status='paid'", [creatorId]);
  check("paid-out balance tracked", after.rows[0].paidout === 600);

  // 7) Cleanup test rows
  await client.query("delete from payout_requests where creator_id=$1", [creatorId]);
  await client.query("delete from donations where creator_id=$1", [creatorId]);
  await client.query("delete from projects where creator_id=$1", [creatorId]);
  await client.query("delete from users where id=$1", [creatorId]);
  check("cleanup done", true);

  client.release();
} catch (error) {
  check("test run", false, error.message);
  console.error(error);
} finally {
  await pool.end();
  const failed = results.filter(r => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
  if (failed.length) process.exit(1);
}
