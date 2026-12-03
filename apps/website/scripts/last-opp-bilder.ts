/**
 * Laster opp bildene til lukene til R2, via appen.
 *
 *   vpx scripts/last-opp-bilder.ts                                  # til dev-serveren
 *   vpx scripts/last-opp-bilder.ts --url https://<din-app>.workers.dev
 *
 * Bildene ligger i bilder/<mappe>/<navn>.<jpg|png|webp|avif|gif|svg>, og
 * bilder/luke-01/1.jpg blir R2-nøkkelen luke-01/1. Et bilde med samme nøkkel
 * blir erstattet. Lydklipp (mp3, m4a, ogg og wav) lastes opp på samme måte.
 *
 * ADMIN_TOKEN leses fra miljøet, eller fra .env når den ikke er satt der.
 * Mot produksjon må den være lik secret-en satt med `vpx void secret put ADMIN_TOKEN`.
 */
import { existsSync } from "node:fs";
import { readdir, readFile, stat } from "node:fs/promises";
import { join, parse } from "node:path";
import { parseArgs } from "node:util";
import { IMAGE_KEY, MAX_IMAGE_BYTES, UPLOAD_TYPES } from "../src/images.ts";

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { url: { type: "string", default: "http://localhost:6767" } },
});
const root = positionals[0] ?? "bilder";
const baseUrl = values.url.replace(/\/+$/, "");

if (!process.env.ADMIN_TOKEN && existsSync(".env")) process.loadEnvFile(".env");
const token = process.env.ADMIN_TOKEN;
if (!token) fail("Mangler ADMIN_TOKEN. Sett den i .env eller i miljøet.");

const images = await findImages(root);
console.log(`Laster opp ${images.length} bilder fra ${root}/ til ${baseUrl}\n`);

let failures = 0;
for (const image of images) {
  const response = await fetch(`${baseUrl}/api/admin/bilder/${image.key}`, {
    method: "PUT",
    headers: { authorization: `Bearer ${token}`, "content-type": image.type },
    body: new Uint8Array(await readFile(image.path)),
  }).catch((error: unknown) => fail(`Fikk ikke kontakt med ${baseUrl}: ${String(error)}`));

  if (response.ok) {
    console.log(`  ✓ ${image.key}  (${image.path})`);
  } else {
    failures++;
    console.error(`  ✗ ${image.key}: ${response.status} ${await response.text()}`);
  }
}

console.log(failures ? `\n${failures} bilder feilet.` : "\nFerdig.");
process.exit(failures ? 1 : 0);

async function findImages(dir: string) {
  if (!existsSync(dir)) fail(`Fant ikke mappen ${dir}/.`);

  const found: { key: string; path: string; type: string }[] = [];
  for (const folder of await readdir(dir, { withFileTypes: true })) {
    if (!folder.isDirectory()) continue;
    for (const file of await readdir(join(dir, folder.name), { withFileTypes: true })) {
      const { name, ext } = parse(file.name);
      const type = UPLOAD_TYPES[ext.slice(1).toLowerCase()];
      if (!file.isFile() || !type) continue;

      const path = join(dir, folder.name, file.name);
      const key = `${folder.name}/${name}`.toLowerCase();
      if (!IMAGE_KEY.test(key)) {
        fail(`${path}: mappe- og filnavn kan bare ha små bokstaver, tall og -.`);
      }
      if (found.some((image) => image.key === key)) {
        fail(`${path}: det finnes flere bilder som blir ${key}. Behold bare ett.`);
      }
      if ((await stat(path)).size > MAX_IMAGE_BYTES) fail(`${path}: bildet er større enn 10 MB.`);

      found.push({ key, path, type });
    }
  }
  if (found.length === 0) fail(`Fant ingen bilder i ${dir}/<mappe>/.`);
  return found.sort((a, b) => a.key.localeCompare(b.key, "nb", { numeric: true }));
}

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}
