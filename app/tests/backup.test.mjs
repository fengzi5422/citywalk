// node --experimental-strip-types --test tests/backup.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { buildBackup, parseBackup, planImport, readFileAsText, persistImport } from '../src/core/backup.ts'
import { generatePlan } from '../src/core/scheduler.ts'
import { TEMPLATES } from '../src/data/templates.ts'

const places = JSON.parse(readFileSync(new URL('../src/data/places.json', import.meta.url)))
function trip(days = 2, tpl = TEMPLATES[0]) {
  const prefs = { city:'成都', days, pace:tpl.pace, arrivalTime:660, departureTime:1020,
    arrivalPlace:'东站', departurePlace:'东站', interests:tpl.interests, budget:[300,600],
    mustGo:[], bookings:[], lodging:'待定', lodgingAssumed:true }
  return { id:'a', city:prefs.city, title:'成都', createdAt:1, updatedAt:2, prefs,
    plan:generatePlan(prefs, places, new Date(2026,11,21), tpl.placeIds),
    status:'ready', done:[], skipped:[] }
}
const empty = { trips:[], saved:[], history:[], stateAt:0 }
const parse = t => parseBackup(JSON.stringify(buildBackup({...empty, trips:[t]})))

test('round trips the actual scheduler output, including one-day plans', () => {
  for (const tpl of TEMPLATES) {
    assert.ok(tpl.placeIds.every(id => places.some(p => p.id === id)))
    for (let days = 1; days <= 5; days++) {
      const t = trip(days, tpl)
      assert.deepEqual(parse(t).trips, JSON.parse(JSON.stringify([t])))
      assert.equal(t.plan.days.flatMap(day => day.items).filter(i => i.kind === 'arrival').length, 1)
      assert.ok(t.plan.days.every(day => day.items.some(i => i.placeId)))
    }
  }
})
test('reports invalid nested rows and oversized files', async () => {
  const t = trip()
  t.plan.days[0].items[0] = null
  assert.throws(() => parse(t), /第 1 天第 1 项/)
  t.plan.days = []
  assert.throws(() => parse(t), /行程计划/)
  await assert.rejects(readFileAsText({size: 8*1024*1024+1}), /8 MiB/)
})
test('takes latest duplicate, counts unique changes, preserves equal or newer local versions', () => {
  const local = trip()
  const incoming = buildBackup({...empty, trips:[local,{...local,updatedAt:4},{...local,id:'b'}],saved:['a','a']})
  const first = planImport({...empty,trips:[local]},incoming)
  assert.match(first.summary,/新增 1 份、更新 1 份/)
  assert.equal(first.saved.length,1)
  assert.equal(planImport(first,incoming).changed,false)
  assert.equal(planImport(first,parse(local)).trips[0].updatedAt,4)
})
test('only reports events that survive the history limit', () => {
  const history = Array.from({length:200},(_,i)=>({id:String(i),createdAt:i+4,title:'记录',type:'edit'}))
  const incoming = buildBackup({...empty,history:[{...history[0],id:'old',createdAt:1}]})
  assert.equal(planImport({...empty,history},incoming).changed,false)
})
test('restores earlier keys on quota failure', () => {
  const map = new Map([['a','original']])
  const storage = { getItem:k=>map.get(k)??null, removeItem:k=>map.delete(k),
    setItem(k,v) { if(k==='c') throw Error('quota'); map.set(k,v) } }
  assert.throws(()=>persistImport(storage,[['a','new'],['b','b'],['c','c']]),/存储空间/)
  assert.deepEqual([...map],[['a','original']])
})
