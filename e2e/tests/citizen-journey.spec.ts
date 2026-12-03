import path from "node:path";
import { expect, test, type Page } from "@playwright/test";

const EMAIL = process.env.E2E_EMAIL ?? "e2e@example.test";
const PASSWORD = process.env.E2E_PASSWORD ?? "E2e-Password-123";
const FAKE_STRIPE = process.env.E2E_FAKE_STRIPE ?? "http://127.0.0.1:12111";

/** Remplace Stripe.js (CDN) : la carte est factice, le règlement passe par le faux serveur Stripe de l'API. */
async function stubStripeJs(page: Page) {
  await page.route("https://js.stripe.com/v3/", (route) =>
    route.fulfill({
      contentType: "application/javascript",
      body: `window.Stripe = () => ({
        elements: () => ({ create: () => ({ mount(node) { node.textContent = "carte-factice"; }, destroy() {} }) }),
        confirmCardPayment: async (secret) => {
          const id = secret.replace("_secret_e2e", "");
          await fetch("${FAKE_STRIPE}/_test/pay/" + id, { method: "POST" });
          return {};
        },
      });`,
    }),
  );
}

async function login(page: Page) {
  await page.goto("/login");
  await page.getByLabel("Adresse e-mail").fill(EMAIL);
  await page.getByLabel("Mot de passe").first().fill(PASSWORD);
  await page.getByRole("button", { name: "Se connecter" }).click();
  await page.waitForURL(/\/dashboard/);
}

async function shot(page: Page, name: string) {
  await page.screenshot({ path: path.join(__dirname, "..", "test-results", `${name}.png`), fullPage: true });
}

/**
 * L'API limite à 60 requêtes/minute par utilisateur et tous les parcours partagent le même compte :
 * on laisse la fenêtre se renouveler avant les scénarios suivants, sinon « Trop de requêtes » masque le comportement testé.
 */
const API_QUOTA_WINDOW_MS = 65_000;
async function waitForApiQuota(page: Page) {
  test.setTimeout(API_QUOTA_WINDOW_MS + 90_000);
  await page.waitForTimeout(API_QUOTA_WINDOW_MS);
}

const next = (page: Page) => page.getByRole("button", { name: "Suivant", exact: true });
const saved = (page: Page) => page.getByTestId("document-saved");

/** Service → opération (le sous-service unique est sauté), uniquement par clics. */
async function startPilotApplication(page: Page) {
  await page.goto("/dashboard/services");
  await page.getByRole("link", { name: /Attestations et certificats/ }).click();
  await shot(page, "02-operations");
  await page.getByRole("button", { name: /Commencer/ }).first().click();
  await page.waitForURL(/\/dashboard\/applications\/[0-9a-z]+/);
}

/** Remplit les 4 étapes jusqu'à « Vérification et dépôt ». */
async function reachFinalStep(page: Page, family: string) {
  await startPilotApplication(page);
  await expect(page.getByText(/Étape 1 sur 4/)).toBeVisible();
  await page.getByLabel("Prénoms").fill("Awa");
  await page.getByLabel(/^Nom/).fill(family);
  await next(page).click();
  await expect(page.getByText(/Étape 2 sur 4/)).toBeVisible();

  const pdf = { name: "piece.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4 e2e") };
  await page.getByLabel("Premier document à comparer").setInputFiles(pdf);
  await expect(saved(page)).toHaveCount(1);
  await page.getByLabel("Second document à comparer").setInputFiles(pdf);
  await expect(saved(page)).toHaveCount(2);
  await next(page).click();
  await expect(page.getByText(/Étape 3 sur 4/)).toBeVisible();
  await next(page).click();
  await expect(page.getByText(/Étape 4 sur 4/)).toBeVisible();
}

test.beforeEach(async ({ page }) => {
  await stubStripeJs(page);
  await login(page);
});

test("parcours citoyen : catalogue, formulaire, pièces, tarif, paiement", async ({ page }) => {
  await reachFinalStep(page, "Kone");
  await expect(page.getByText("Total de votre demande")).toBeVisible();
  await expect(page.getByText(/25,00/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Soumettre" })).toHaveCount(0);
  await shot(page, "08-frais");

  await page.getByRole("button", { name: "Payer en ligne" }).click();
  await page.getByRole("button", { name: "Préparer le paiement" }).click();
  await expect(page.getByText("carte-factice")).toBeVisible();
  await page.getByRole("button", { name: "Payer et confirmer" }).click();
  await page.waitForURL(/\/dashboard\/applications$/);
  await expect(page.getByText("Soumise").first()).toBeVisible();
  await shot(page, "10-liste-apres-paiement");
});

test("reprise : un paiement préparé reste réglable après rechargement", async ({ page }) => {
  await reachFinalStep(page, "Reprise");
  await page.getByRole("button", { name: "Payer en ligne" }).click();
  await page.getByRole("button", { name: "Préparer le paiement" }).click();
  await expect(page.getByText("carte-factice")).toBeVisible();

  await page.reload();
  await expect(page.getByText(/Paiement en attente/).first()).toBeVisible();
  await shot(page, "11-reprise");
  await page.getByRole("button", { name: /Reprendre le paiement|Préparer le paiement/ }).click();
  await expect(page.getByText("carte-factice")).toBeVisible();
  await page.getByRole("button", { name: "Payer et confirmer" }).click();
  await page.waitForURL(/\/dashboard\/applications$/);
});

test("annulation : le dossier redevient un brouillon modifiable", async ({ page }) => {
  await waitForApiQuota(page);
  await reachFinalStep(page, "Annule");
  await page.getByRole("button", { name: "Payer en ligne" }).click();
  await page.getByRole("button", { name: "Préparer le paiement" }).click();
  await expect(page.getByText("carte-factice")).toBeVisible();

  await page.getByRole("button", { name: "Annuler le paiement" }).click();
  await expect(page.getByText(/Paiement annulé/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Payer en ligne" })).toBeVisible();
  await shot(page, "12-annulation");
});

test("prestation gratuite : dépôt direct, puis l'agent visualise les pièces", async ({ page, browser }) => {
  await page.goto("/dashboard/services");
  await page.getByRole("link", { name: /État civil/ }).click();
  await shot(page, "13-gratuit-catalogue");
  await page.getByRole("button", { name: /Transcription d.acte de décès/ }).click();
  await page.waitForURL(/\/dashboard\/applications\/[0-9a-z]+/);

  await page.getByLabel(/^Prénoms du défunt/).fill("Yao");
  await page.getByLabel(/^Nom du défunt/).fill("Kouame");
  await next(page).click();
  await expect(page.getByText(/Étape 2 sur 5/)).toBeVisible();

  const pdf = { name: "piece.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4 e2e") };
  const files = page.locator('input[type="file"]');
  const count = await files.count();
  for (let index = 0; index < count; index++) {
    await files.nth(index).setInputFiles(pdf);
    await expect(saved(page)).toHaveCount(index + 1);
  }
  for (const stepNumber of [3, 4, 5]) {
    await next(page).click();
    await expect(page.getByText(new RegExp(`Étape ${stepNumber} sur 5`))).toBeVisible();
  }
  await expect(page.getByText(/0,00/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Préparer le paiement" })).toHaveCount(0);
  await shot(page, "14-gratuit-final");
  await page.getByRole("button", { name: "Soumettre" }).click();
  await expect(page.getByText(/Votre dossier a été déposé/)).toBeVisible();

  // Chronologie du dossier : l'événement de dépôt est l'étape actuelle.
  const tracking = page.getByRole("region", { name: "Suivi du dossier" });
  await expect(tracking).toBeVisible();
  await expect(tracking.getByText("Étape actuelle")).toBeVisible();
  await expect(tracking.getByRole("listitem").first()).toContainText("Déposé");
  await expect(tracking.getByRole("listitem").first().locator("time")).toHaveAttribute("datetime", /^\d{4}-\d{2}-\d{2}T/);
  await shot(page, "15-chronologie");

  // Côté agent : la même pièce s'affiche dans la revue du dossier, avec le libellé du champ.
  const applicationKey = /applications\/([0-9A-Za-z]+)/.exec(page.url())?.[1];
  expect(applicationKey).toBeTruthy();
  const agentContext = await browser.newContext({ baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3100" });
  const agent = await agentContext.newPage();
  await agent.goto("/login");
  await agent.getByLabel("Adresse e-mail").fill(process.env.E2E_AGENT_EMAIL ?? "agent-e2e@example.test");
  await agent.getByLabel("Mot de passe").first().fill(process.env.E2E_AGENT_PASSWORD ?? "Agent-E2e-Pass-123");
  await agent.getByRole("button", { name: "Se connecter" }).click();
  await agent.waitForURL(/\/staff/);
  await agent.goto(`/staff/applications/${applicationKey}`);
  await agent.getByRole("button", { name: "Aperçu" }).first().click();
  await expect(agent.getByTestId("document-preview").locator("iframe")).toBeVisible();
  await agent.screenshot({ path: path.join(__dirname, "..", "test-results", "17-apercu-agent.png"), fullPage: true });
  await agent.getByRole("button", { name: "Fermer l'aperçu" }).click();
  await expect(agent.getByTestId("document-preview")).toHaveCount(0);

  // Prise en charge par l'agent : la chronologie du citoyen compte deux événements, le plus récent en tête.
  await agent.getByRole("button", { name: "Prendre en instruction" }).click();
  await expect(agent.getByText("Décision enregistrée.")).toBeVisible();
  await page.reload();
  const timeline = page.getByRole("region", { name: "Suivi du dossier" }).getByRole("listitem");
  await expect(timeline).toHaveCount(2);
  await expect(timeline.nth(0)).toContainText("En instruction");
  await expect(timeline.nth(0)).toContainText("Étape actuelle");
  await expect(timeline.nth(0)).toContainText("par agent");
  await expect(timeline.nth(1)).toContainText("Déposé");
  await expect(timeline.nth(1)).not.toContainText("Étape actuelle");
  await shot(page, "18-chronologie-deux-evenements");
  await agentContext.close();
});

test("pièce : voir puis supprimer une pièce envoyée", async ({ page }) => {
  await waitForApiQuota(page);
  await startPilotApplication(page);
  await page.getByLabel("Prénoms").fill("Awa");
  await page.getByLabel(/^Nom/).fill("Piece");
  await next(page).click();
  await expect(page.getByText(/Étape 2 sur 4/)).toBeVisible();

  const pdf = { name: "piece.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4 e2e") };
  await page.getByLabel("Premier document à comparer").setInputFiles(pdf);
  await expect(saved(page)).toHaveCount(1);
  await page.getByRole("button", { name: "Voir" }).click();
  await expect(page.getByTestId("document-preview").locator("iframe")).toBeVisible();
  await shot(page, "16-apercu-usager");
  await page.getByRole("button", { name: "Fermer l'aperçu" }).click();
  await expect(page.getByTestId("document-preview")).toHaveCount(0);

  await page.getByRole("button", { name: "Supprimer" }).click();
  await expect(saved(page)).toHaveCount(0);
  await expect(page.getByText("Pièce supprimée.")).toBeVisible();
});

test("photo d'identité : recadrage avant l'envoi (JPEG)", async ({ page }) => {
  // Aucun formulaire à photo n'est publié sur la base de test : le champ fichier est renommé côté réponse
  // et l'envoi est simulé ; on vérifie que c'est bien l'image recadrée qui part.
  let uploadedBody = "";
  await page.route(/\/api\/v1\/applications\/[0-9A-Za-z]+$/, async (route) => {
    if (route.request().method() !== "GET") return route.continue();
    const response = await route.fetch();
    const json = await response.json();
    let renamed = false;
    for (const step of json.data.form_schema.steps) {
      for (const field of step.fields ?? []) {
        if (!renamed && field.type === "file") {
          field.field_key = "identity_photo_crop";
          renamed = true;
        }
      }
    }
    await route.fulfill({ response, json });
  });
  await page.route(/\/api\/v1\/applications\/[0-9A-Za-z]+\/documents$/, async (route) => {
    uploadedBody = route.request().postDataBuffer()?.toString("latin1") ?? "";
    await route.fulfill({ status: 201, json: { data: { key: "doc-e2e", field_key: "identity_photo_crop" } } });
  });

  await startPilotApplication(page);
  await page.getByLabel("Prénoms").fill("Awa");
  await page.getByLabel(/^Nom/).fill("Photo");
  await next(page).click();
  await expect(page.getByText(/Étape 2 sur 4/)).toBeVisible();

  const png = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAACgAAAA8CAIAAACb22+3AAAAOklEQVR4nO3NMQEAMAgAoLlcBjOisezg4wMFiK58F/7JKhaLxWKxWCwWi8VisVgsFovFYrFYLBaLlwba4AH0hJv8tAAAAABJRU5ErkJggg==",
    "base64",
  );
  await page.locator('input[type="file"]').first().setInputFiles({ name: "portrait.png", mimeType: "image/png", buffer: png });
  await expect(page.getByRole("dialog", { name: "Recadrer la photo" })).toBeVisible();
  await shot(page, "15-recadrage");
  await page.getByRole("button", { name: "Valider le cadrage" }).click();
  await expect(saved(page)).toHaveCount(1);
  expect(uploadedBody).toContain("image/jpeg");
  expect(uploadedBody).toContain("portrait.jpg");
});

test("date : saisie au format jj/mm/aaaa, date inexistante refusée, valeur conservée", async ({ page }) => {
  await waitForApiQuota(page);
  await page.goto("/dashboard/services");
  await page.getByRole("link", { name: /État civil/ }).click();
  await page.getByRole("button", { name: /Transcription d.acte de naissance/ }).click();
  await page.waitForURL(/\/dashboard\/applications\/[0-9a-z]+/);

  const birth = page.getByLabel(/^Date de naissance/);
  await birth.pressSequentially("31021990");
  await expect(birth).toHaveValue("31/02/1990");
  await expect(birth).toHaveAttribute("aria-invalid", "true");
  await expect(page.getByRole("alert").filter({ hasText: "Date invalide" })).toBeVisible();

  await birth.fill("");
  await birth.pressSequentially("15031990");
  await expect(birth).toHaveValue("15/03/1990");
  await expect(birth).not.toHaveAttribute("aria-invalid", "true");
  await expect(page.getByRole("alert").filter({ hasText: "Date invalide" })).toHaveCount(0);

  await page.getByLabel(/^Prénoms figurant sur l.acte/).fill("Yao");
  await page.getByLabel(/^Nom figurant sur l.acte/).fill("Kouame");
  await page.getByLabel(/^Date de délivrance de l.acte/).pressSequentially("01022020");
  await shot(page, "16-date-francaise");
  await next(page).click();
  await expect(page.getByText(/Étape 2 sur 5/)).toBeVisible();
  await page.getByRole("button", { name: "Précédent" }).click();
  await expect(page.getByLabel(/^Date de naissance/)).toHaveValue("15/03/1990");
  await expect(page.getByLabel(/^Date de délivrance de l.acte/)).toHaveValue("01/02/2020");
});
