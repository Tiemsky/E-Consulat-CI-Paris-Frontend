# e-Consulat Paris — Frontend web

Frontend web indépendant basé sur Next.js, React, TypeScript, Tailwind CSS et shadcn/ui. Le dépôt est préparé séparément de l’API Laravel ; le premier écran est statique et le branchement API sera réalisé dans une étape dédiée.

## Développement local

Prérequis : Node.js 20.9 ou plus récent.

```bash
npm install
npm run dev
```

Ouvrir [http://localhost:3000](http://localhost:3000).

## Développement dans Docker

```bash
docker compose -f compose.dev.yaml up --build
```

Le code est monté dans le conteneur pour le rechargement à chaud. Le port local se règle avec `FRONTEND_PORT` (3000 par défaut).

## Image de production

```bash
docker compose up --build -d
```

L’image utilise la sortie Next.js `standalone`, un utilisateur non privilégié et un healthcheck HTTP. L’interface est disponible sur [http://localhost:3000](http://localhost:3000).

Citizen journey: `/dashboard/services` loads the Paris catalog and creates a draft for a published internal form. `/dashboard/applications/[applicationKey]` supports saved payloads, conditional fields, repeaters, document uploads, beneficiary/delivery/premium options, pricing, external payment receipts, Stripe card payments, submission, corrections, timeline and issued documents. Dashboard links stay inside the citizen space.

Set `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` before building the frontend to enable card entry. Backend Stripe credentials and published form templates must be configured separately. No service draft is automatically published by the frontend. Card data is collected by Stripe.js hosted fields.

Local verification (2026-12-03): Docker ESLint, TypeScript and production build pass; catalog and application page routes return HTTP 200. The active local API currently returns 3 categories / 5 configurations / 0 published forms. Creation and submission cannot be exercised through this catalog until an authorized administrator publishes a form. A complete browser journey and a real Stripe test payment have not been verified.
