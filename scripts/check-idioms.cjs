// Run from the repository root with node scripts/check-idioms.cjs YYYY-MM-DD
const fs = require('node:fs')
const path = require('node:path')
const target = process.argv[2]
if (!/^\d{4}-\d\d-\d\d$/.test(target || '')) throw Error('请指定 YYYY-MM-DD')
const seen = new Map()
const dates = new Set()
function scan(dir) {
  for (const item of fs.readdirSync(dir, {withFileTypes:true})) {
    const file = path.join(dir,item.name)
    if (item.isDirectory()) { scan(file); continue }
    if (item.name === 'README.md' || !item.name.endsWith('.md')) continue
    const date = item.name.slice(0,-3)
    if (!/^\d{4}-\d\d-\d\d$/.test(date) ||
        file !== path.join('history',date.slice(0,4),date.slice(5,7),date+'.md'))
      throw Error('归档路径异常 '+file)
    const rows = fs.readFileSync(file,'utf8').split(/\r?\n/).filter(x=>/^###\s/.test(x))
    const expected = date < '2026-12-27' ? 5 : 10
    if (rows.length !== expected) throw Error(date+' 应有 '+expected+' 条，实际 '+rows.length)
    rows.forEach((row,i)=>{
      const m = row.match(/^###\s+(\d+)\s+([^·]+)·\s*\S/u)
      if (!m || Number(m[1]) !== i+1) throw Error(file+' 标题异常 '+row)
      const key = m[2].normalize('NFKC').replace(/[\s\p{P}\p{Cf}]/gu,'')
      if (!/^\p{Script=Han}+$/u.test(key)) throw Error('词条格式异常 '+row)
      if (seen.has(key)) throw Error('重复成语 '+key+' '+seen.get(key)+' / '+date)
      seen.set(key,date)
    })
    dates.add(date)
  }
}
scan('history')
for (const day of ['2026-12-23','2026-12-24','2026-12-25','2026-12-26',target])
  if (!dates.has(day)) throw Error('缺少归档 '+day)
console.log(dates.size+' 期，共 '+seen.size+' 个成语，无重复')
