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
