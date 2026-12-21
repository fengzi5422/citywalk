import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { pathToFileURL } from 'node:url'

const tools = path.resolve(process.env.TEST_TOOLS || '../tools')
const require = createRequire(path.join(tools, 'package.json'))
const {default: puppeteer} = await import(pathToFileURL(require.resolve('puppeteer-core')))
const base = new URL(process.argv[2])
const dir = path.resolve(process.argv[3])
fs.mkdirSync(dir,{recursive:true})
const browser=await puppeteer.launch({executablePath:process.env.CHROME_BIN||tools+'/chromium',
  pipe:true,headless:true,timeout:30000,
  env:{PATH:process.env.PATH,LANG:'C.UTF-8',HOME:tools,LD_LIBRARY_PATH:tools+'/lib'},
  args:['--disable-background-networking','--no-proxy-server','--disable-gpu','--disable-dev-shm-usage']})
const page=await browser.newPage()
const fonts=tools+'/node_modules/@fontsource-variable/noto-sans-sc'
let errors=[],block=false,tiles=0
const pause=ms=>new Promise(r=>setTimeout(r,ms))
const click=async s=>{await page.waitForSelector(s,{visible:true});await page.click(s);await pause(240)}
const shown=s=>page.waitForFunction(s=>document.body.innerText.includes(s),{},s)
const key=async s=>{await page.keyboard.press(s);await pause(200)}
const shot=async name=>{
  await page.mouse.move(0,0)
  await pause(450)
  await page.evaluate(()=>document.fonts.ready)
  const m=await page.evaluate(()=>[window.innerWidth,document.documentElement.scrollWidth,
    ...Array.from(document.querySelectorAll('.page,.page-body,.discover,.phone,.atlas')).map(x=>x.scrollWidth-x.clientWidth)])
  assert.ok(m[1]<=m[0]+1 && m.slice(2).every(x=>x<2),name+' overflow '+m)
  if (!process.env.QUICK) await page.screenshot({path:path.join(dir,name+'.png')})
  console.log(name,m.join(' '))
}
try{
  page.setDefaultTimeout(20000)
  page.on('pageerror',e=>errors.push(e.message))
  await page.setRequestInterception(true)
  page.on('request',async req=>{
    const url=new URL(req.url())
    if(url.hostname==='tiles.openfreemap.org')return block?req.abort():req.continue()
    if(url.protocol==='data:')return req.continue()
    if(url.origin!==base.origin)return req.abort()

    if(!url.pathname.startsWith('/local-font/'))return req.continue()
    const file=path.resolve(fonts,url.pathname.slice(12))
    if(!file.startsWith(fonts+'/')||!fs.existsSync(file))return req.abort()
    const css=file.endsWith('.css')
    const body=css ? fs.readFileSync(file,'utf8')+'\n:root,body,button,input,select,.leaflet-tooltip{font-family:"Noto Sans SC Variable",sans-serif!important}' : fs.readFileSync(file)
    return req.respond({body,contentType:css?'text/css':'font/woff2'})
  })
  await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}])
  page.on('response',r=>{if(r.url().startsWith('https://tiles.openfreemap.org/')&&r.status()===200)tiles++})
  await page.setViewport({width:1366,height:940})
  await page.goto(base.href,{waitUntil:'load'})
  await page.addStyleTag({url:base.origin+'/local-font/index.css'})
  const select='select[aria-label="切换城市"]'
  await page.waitForSelector(select)
  for(const city of ['成都','上海','重庆','西安','北京','杭州']){
    await page.select(select,city)
    await shown(city+'，慢慢走')
  }
  await shot('city-home')
  await page.evaluate(()=>Promise.all([...document.fonts].filter(f=>f.family.includes('Noto Sans SC')).map(f=>f.load())))
  await click('.atlas-toggle')
  await page.waitForFunction(()=>document.querySelector('.leaflet-tile-loaded')||document.body.innerText.includes('底图暂不可达'))
  await pause(1000)
  assert.equal(await page.$$eval('.map-picker option',a=>a.length),20)
  assert.ok(await page.$('.grouped'))
  await shot('city-map')
  const stats=()=>page.$$eval('canvas[data-roads]',list=>list.reduce((a,c)=>[a[0]+Number(c.dataset.roads),a[1]+Number(c.dataset.water)],[0,0]))
  console.log('OpenFreeMap 200, roads and water',tiles,await stats())
  assert.ok((await stats()).every(n=>n>0))
  await click('.grouped')
  await page.select('.map-picker','2')
  await shown('查看浙江省博物馆孤山馆区详情')
  await click('.atlas-toggle')
  for(const width of [320,375,768,390]){
    await page.setViewport({width,height:844})
    await shot('city-'+width)
  }
  await click('.hero-btn')
  await shot('city-create')
  for(let i=0;i<3;i++)await click('.footbtn .btn-primary')
  await page.waitForSelector('.viewswitch')
  await shot('city-timeline')
  block=true
  await page.setCacheEnabled(false)
  await click('.viewswitch button:nth-child(2)')
  await shown('底图暂不可达')
  await shot('city-fallback')
  await click('.leaflet-control-zoom-in')
  if(await page.$('.atlas ~ button'))await click('.atlas ~ button')
  await click('.map-tools button')
  await click('.pin-index')
  block=false
  await page.setCacheEnabled(true)
  await click('.map-tools button:nth-child(2)')
  await page.waitForFunction(()=>document.querySelector('.leaflet-tile-loaded')||document.body.innerText.includes('底图暂不可达'))
  await pause(1200)
  await shot('city-route')
  console.log('OpenFreeMap total 200, roads and water',tiles,await stats())
  assert.ok((await stats())[0]>0,'No streets')
  assert.deepEqual(errors,[])
  console.log('PASS')
}catch(e){
  console.error(e.message,errors,await page.evaluate(()=>document.body.innerText.slice(0,360)))
  process.exitCode=1
}finally{await browser.close()}
