import app from './app.js'

// Entrada do Cloudflare Worker: `wrangler dev` (local, com D1 local) e
// `wrangler deploy` (remoto) usam este arquivo como `main`.
// NÃO há servidor Node aqui: quem serve é o runtime do Workers.
// Para rodar local: `npm run dev` dentro de apps/api.

export default app
