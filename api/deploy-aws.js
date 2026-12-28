#!/usr/bin/env node
const { execSync } = require("child_process");
const fs = require("fs");
const path = require("path");

const API_DIR = __dirname;
const SLS_BIN = "/media/oscar/disk3/var/www/html/RoutineHero/routinehero.com/api/node_modules/.bin/serverless";

function loadEnvFile(envPath) {
  if (!fs.existsSync(envPath)) return;
  for (const rawLine of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq === -1) continue;
    const k = line.slice(0, eq).trim();
    const v = line.slice(eq + 1).trim().replace(/^(['"])(.*)\1$/, "$2");
    if (k && !(k in process.env)) {
      process.env[k] = v;
    }
  }
}

function main() {
  loadEnvFile(path.join(API_DIR, ".env"));
  loadEnvFile(path.resolve(API_DIR, "../.env"));

  if (!process.env.AWS_SHARED_CREDENTIALS_FILE && fs.existsSync("/tmp/aws_credentials")) {
    process.env.AWS_SHARED_CREDENTIALS_FILE = "/tmp/aws_credentials";
  }

  console.log("1/3 Compiling API TypeScript...");
  try {
    execSync("docker exec api-api.hak.abc-1 npm run compile", { cwd: API_DIR, stdio: "inherit" });
  } catch (_) {
    execSync("npm run compile", { cwd: API_DIR, stdio: "inherit" });
  }

  const slsCmd = fs.existsSync(SLS_BIN) ? SLS_BIN : "npx serverless";
  console.log("2/3 Deploying Serverless stack to AWS (us-east-1)...");
  execSync(`${slsCmd} deploy --verbose`, { cwd: API_DIR, stdio: "inherit", env: process.env });

  console.log("3/3 Fetching permanent API URL...");
  const info = execSync(`${slsCmd} info --verbose`, { cwd: API_DIR, env: process.env }).toString();
  console.log(info);
  const match = info.match(/HttpApiUrl:\s*(https:\/\/[^\s]+)/i) || info.match(/(https:\/\/[a-z0-9]+\.execute-api\.us-east-1\.amazonaws\.com[^\s]*)/i);
  if (match && match[1]) {
    const url = match[1].replace(/\/+$/, "");
    fs.writeFileSync(path.join(API_DIR, ".aws_api_url"), url + "\n", "utf8");
    console.log("\nPERMANENT_AWS_API_URL=" + url);
  }
}

main();
