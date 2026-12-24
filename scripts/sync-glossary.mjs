import { readFile, writeFile } from "node:fs/promises";
const s = await readFile("supabase/functions/wall-e/glossary.js", "utf8");
await writeFile("walle-glossary.js", "/* Copied from supabase/functions/wall-e/glossary.js. Regenerate with: node scripts/sync-glossary.mjs */\n" + s.replace("export const GLOSSARY = [", "window.WK_GLOSS_STEEL = ["));
console.log("walle-glossary.js written");
