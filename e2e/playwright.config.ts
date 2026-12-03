import { defineConfig } from "@playwright/test";

/**
 * Les tests pilotent un front déjà démarré (E2E_BASE_URL, 3100 par défaut) branché sur une API de test.
 *
 * Pile locale :
 *  1. `node e2e/support/fake-stripe.mjs` : faux Stripe sur 127.0.0.1:12111 (l'API l'appelle via STRIPE_API_BASE,
 *     honoré uniquement en environnement local/testing) ;
 *  2. API Laravel sur une base neuve (migrate:fresh --seed + TestUserSeeder), prestation « concordance_certificate »
 *     activée, publiée, `payment_enabled=true`, `death_certificate_transcription` activée et publiée (gratuite) ;
 *     AUTH_WEB_ORIGINS doit inclure l'origine du front ;
 *  3. front : NEXT_PUBLIC_API_URL=<api>/api/v1 NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_x npm run dev -- --port 3100.
 *
 * Stripe.js (CDN) est remplacé dans les tests : aucun appel réel à Stripe.
 * Variables : E2E_BASE_URL, E2E_EMAIL, E2E_PASSWORD, E2E_FAKE_STRIPE.
 * La limite de l'API est de 60 requêtes/minute : espacer les exécutions répétées.
 */
export default defineConfig({
  testDir: "./tests",
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  reporter: [["list"]],
  use: {
    baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3100",
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
    locale: "fr-FR",
  },
  outputDir: "./test-results",
});
