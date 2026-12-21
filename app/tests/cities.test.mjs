import test from 'node:test'
import assert from 'node:assert/strict'
import { destinations } from '../src/data/cities.ts'
import { catalog, PLACES, placesFor } from '../src/data/places.ts'
import { routesFor, findTemplate } from '../src/data/templates.ts'
import { generatePlan, PACE_CONF } from '../src/core/scheduler.ts'
import { buildBackup,parseBackup } from '../src/core/backup.ts'

test('six destinations, unique keys and backwards compatible IDs',()=>{
  assert.equal(destinations.length,6)
  assert.equal(new Set(PLACES.map(p=>p.id)).size,PLACES.length)
  assert.equal(catalog.length,120)
  assert.equal(new Set(destinations.flatMap(routesFor).map(t=>t.id)).size,18)
})
for(const city of destinations) test(city.name+' 3 routes and 1–5 day plans at each pace',()=>{
  const places=placesFor(city.name)
  const ids=new Set(places.map(p=>p.id))
  assert.equal(new Set(places.map(p=>p.name)).size,20)
  for(const p of places) assert.ok(Math.abs(p.lat-city.origin[0])<1 && Math.abs(p.lng-city.origin[1])<1)
  function check(pace,days,tpl){
    const prefs={ city:city.name, days, pace, arrivalTime:660, departureTime:1020,
      arrivalPlace:city.station, departurePlace:city.station, interests:tpl?.interests??['历史','美食'], budget:[300,600],
      mustGo:[], bookings:[], lodging:'待定', lodgingAssumed:true }
    const plan=generatePlan(prefs,catalog,new Date(2026,11,21),tpl?.placeIds??[])
    const used=plan.days.flatMap(d=>d.items.map(i=>i.placeId)).filter(Boolean)
    assert.ok(plan.days.every(d=>d.items.some(i=>i.placeId)),pace+' '+days+' days')
    assert.equal(plan.days.length,days)
    assert.ok(used.every(id=>ids.has(id)))
    assert.equal(new Set(used).size,used.length)
    const t={id:'t',city:prefs.city,title:prefs.city,createdAt:1,updatedAt:2,prefs,plan,status:'ready',done:[],skipped:[]}
    assert.deepEqual(parseBackup(JSON.stringify(buildBackup({trips:[t],saved:[],history:[],stateAt:0}))).trips,JSON.parse(JSON.stringify([t])))
  }
  for(const tpl of routesFor(city)){
    assert.ok(findTemplate(tpl.id).placeIds.every(id=>ids.has(id)))
    check(tpl.pace,tpl.days,tpl)
  }
  for(const pace of Object.keys(PACE_CONF))for(let i=1;i<=5;i++)check(pace,i)
})
