import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { PGlite } from '@electric-sql/pglite'

test('fresh schema, receipt decisions, replay and morning totals', async () => {
  const db = new PGlite()
  try {
    await db.exec(`create role anon; create role authenticated; create role service_role;
      create schema storage; create table storage.buckets(id text primary key,name text,public boolean)`)
    const schema = await readFile(new URL('../supabase/schema.sql', import.meta.url),'utf8')
    await db.exec(schema)
    await db.exec(schema)
    await db.exec('set search_path to cashflowos,public')
    const report = async () => (await db.query('select morning_cash_report() as report')).rows[0].report
    const initial = await report()
    assert.equal(initial.verified_collections_myr,0)
    assert.equal(initial.receipts_awaiting_review,0)
    assert.equal(initial.first_follow_up,'No follow-up needed')
    const assess = async (id,hash,amount,clear) => {
      await db.query('insert into receipt_intake(message_id,sent_at) values ($1,now()) on conflict do nothing',[id])
      await db.query("select assess_receipt($1,$2,'Fuel station',$3,current_date,$4,'Review total')",[id,hash,amount,clear])
    }
    await assess('a','hash-a',200,true)
    await assess('a','hash-a',200,true)
    await assess('same-photo','hash-a',200,true)
    await assess('large','hash-b',200.01,true)
    await assess('unclear','hash-c',null,false)
    const stages = (await db.query('select message_id,stage from receipt_intake')).rows
    assert.deepEqual(Object.fromEntries(stages.map(r=>[r.message_id,r.stage])),{a:'filed','same-photo':'duplicate',large:'review',unclear:'review'})
    await db.exec("update receipt_intake set review_at=now()-interval '1 day' where stage='review'")
    assert.equal((await report()).receipts_awaiting_review,2)
    await db.exec("select decide_receipt('large','file','Shop',200.01,current_date); select decide_receipt('large','file','Shop',200.01,current_date); select decide_receipt('unclear','dismiss',null,null,null)")
    assert.equal((await db.query("select count(*)::int as n from records where category='cash_out'")).rows[0].n,2)
    assert.equal((await report()).verified_collections_myr,0)
    await db.exec(`insert into records(title,category,status,amount) values('Invoice','cash_in','pending',125);
      update records set status='paid' where title='Invoice'`)
    assert.ok((await db.query("select verified_at from records where title='Invoice'")).rows[0].verified_at)
    await db.exec("update records set verified_at=((now() at time zone 'Asia/Kuala_Lumpur')::date-1+time '13:00') at time zone 'Asia/Kuala_Lumpur' where title='Invoice'")
    assert.equal((await report()).verified_collections_myr,125)
    assert.equal((await db.query("select has_function_privilege('anon','cashflowos.morning_cash_report()','execute') as allowed")).rows[0].allowed,false)
  } finally { await db.close() }
})
