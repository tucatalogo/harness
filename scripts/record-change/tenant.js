// Finds out which tenant and stack the change is for.

const fs = require("fs");
const path = require("path");
const { parseEnv } = require("util");
const { fail, normalize } = require("./change");

// tc-api.sh gives .env priority over the environment: do the same, so both
// resolve the same tenant.
function loadEnvFile() {
  if (fs.existsSync(".env")) Object.assign(process.env, parseEnv(fs.readFileSync(".env", "utf8")));
}

// Reads id, URL and name. The api key column is skipped on purpose.
function readCredentials(file) {
  const row = (fs.readFileSync(file, "utf8").split("\n")[1] || "").replace(/\r/g, "");
  const [id = "", , url = "", ...name] = row.split(",");
  let label = name.join(",");
  if (label.startsWith('"')) label = label.slice(1).replace(/"$/, "").replace(/""/g, '"');
  return { id, url, name: label || path.basename(file, ".csv"), file };
}

function resolveTenant(wanted) {
  const env = process.env;
  let tenants;
  if (env.TUCATALOGO_TENANT_ID && env.TUCATALOGO_API_KEY) {
    tenants = [{ id: env.TUCATALOGO_TENANT_ID, name: "", url: "" }];
  } else if (env.TUCATALOGO_CREDENTIALS) {
    tenants = [readCredentials(env.TUCATALOGO_CREDENTIALS)];
  } else {
    const files = fs.existsSync("credentials") ? fs.readdirSync("credentials") : [];
    tenants = files.filter((f) => f.endsWith(".csv")).map((f) => readCredentials(`credentials/${f}`));
  }
  if (!tenants.length) fail("No credentials: copy the CSV from the portal to credentials/.");

  const matches = (needle) =>
    tenants.filter(
      (t) =>
        t.id === needle ||
        normalize(`${t.name} ${t.file ? path.basename(t.file, ".csv") : ""}`).includes(normalize(needle)),
    );
  let found = tenants;
  if (wanted) found = matches(wanted);
  else if (tenants.length > 1 && env.TUCATALOGO_NEGOCIO) found = matches(env.TUCATALOGO_NEGOCIO);
  if (found.length !== 1) {
    const list = tenants.map((t) => `  ${t.name}  (${t.id})`).join("\n");
    fail(`Choose exactly one tenant with --tenant <id|name>:\n${list}`);
  }

  const tenant = found[0];
  if (!/^[\w-]+$/.test(tenant.id)) fail("The tenant id is missing or not valid.");
  const url = tenant.url || env.TUCATALOGO_API_URL || "https://api.tucatalogo.co";
  tenant.stack = new URL(url).hostname.replace(/^api\./, "").split(".")[0];
  return tenant;
}

module.exports = { loadEnvFile, resolveTenant };
