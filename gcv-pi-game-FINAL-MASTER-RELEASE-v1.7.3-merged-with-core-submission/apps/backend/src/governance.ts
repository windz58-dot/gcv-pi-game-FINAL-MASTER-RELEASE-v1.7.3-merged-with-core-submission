import fs from "node:fs";
import path from "node:path";
import YAML from "yaml";

const GOV_PATH = process.env.GOV_PATH || path.join(process.cwd(), "config", "governance.yaml");
const GOV_EXAMPLE = path.join(process.cwd(), "config", "governance.example.yaml");

let cache: any = null;
let lastLoad = 0;

export function loadGovernance() {
  const now = Date.now();
  if (cache && now - lastLoad < 5000) return cache; // light caching
  const p = fs.existsSync(GOV_PATH) ? GOV_PATH : GOV_EXAMPLE;
  const raw = fs.readFileSync(p, "utf-8");
  cache = YAML.parse(raw);
  lastLoad = now;
  return cache;
}
