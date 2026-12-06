// Helper local (não vai para o deploy): roda SQL no D1 remoto via Cloudflare API.
// Uso: node scripts/d1-remote.mjs "SELECT ..." ["SELECT ..." ...]
// Requer: /opt/hatch/bin/cloudflare execute (conexão Cloudflare já autorizada).
import { execFileSync } from 'node:child_process'

const ACCOUNT = '0d9bd46f518a9f0f92661e1778fd5ffe'
const DB = '04c2f5b0-8bb2-4c7f-93f8-ee8a9c12af75'

const statements = process.argv.slice(2)
if (statements.length === 0) {
  console.error('Uso: node scripts/d1-remote.mjs "<sql>" ...')
  process.exit(1)
}

const code = `async () => {
  const results = []
  for (const sql of ${JSON.stringify(statements)}) {
    const r = await cloudflare.request({ method: 'POST', path: '/accounts/${ACCOUNT}/d1/database/${DB}/query', body: { sql, params: [] } })
    results.push(r.result?.[0] ?? r)
  }
  return results
}`

const out = execFileSync(
  '/opt/hatch/bin/cloudflare',
  ['execute', '--arguments-json', JSON.stringify({ account_id: ACCOUNT, code })],
  { encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 },
)
const parsed = JSON.parse(out)
const text = parsed.content?.[0]?.text ?? out
const data = JSON.parse(text)
const list = Array.isArray(data) ? data : (data.result ?? [])
for (const res of list) {
  if (res.results) console.log(JSON.stringify(res.results))
  else console.log(JSON.stringify(res))
  if (res.meta) console.log(`-- meta: changes=${res.meta.changes} success=${res.success}`)
}
