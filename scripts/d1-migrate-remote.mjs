// Aplica um arquivo de migration no D1 remoto via API Cloudflare (/batch).
// Uso: node scripts/d1-migrate-remote.mjs <arquivo.sql>
// O arquivo é dividido em statements (por ';') e enviado em um único batch.
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

const ACCOUNT = '0d9bd46f518a9f0f92661e1778fd5ffe'
const DB = '04c2f5b0-8bb2-4c7f-93f8-ee8a9c12af75'

const file = process.argv[2]
if (!file) {
  console.error('Uso: node scripts/d1-migrate-remote.mjs <arquivo.sql>')
  process.exit(1)
}

const raw = readFileSync(file, 'utf8')
const statements = raw
  .split('\n')
  .filter((line) => !line.trim().startsWith('--'))
  .join('\n')
  .split(';')
  .map((s) => s.trim())
  .filter(Boolean)
  .map((sql) => ({ sql, params: [] }))

console.log(`Statements: ${statements.length}`)

const code = `async () => {
  const r = await cloudflare.request({ method: 'POST', path: '/accounts/${ACCOUNT}/d1/database/${DB}/batch', body: { statements: ${JSON.stringify(statements)} } })
  return r
}`

const out = execFileSync(
  '/opt/hatch/bin/cloudflare',
  ['execute', '--arguments-json', JSON.stringify({ account_id: ACCOUNT, code })],
  { encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 },
)
const parsed = JSON.parse(out)
const text = parsed.content?.[0]?.text ?? out
const data = JSON.parse(text)
const results = data.result ?? data
let failed = 0
for (let i = 0; i < results.length; i++) {
  const res = results[i]
  if (!res.success) {
    failed++
    console.log(`FAIL #${i + 1}: ${statements[i].sql.slice(0, 100)} -> ${JSON.stringify(res.error ?? res)}`)
  }
}
console.log(`Batch done: ${results.length} statements, ${failed} failures.`)
if (failed > 0) process.exit(1)
