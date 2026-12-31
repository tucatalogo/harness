// Finds out which tenant and stack the change is for.

const fs = require("fs");
const path = require("path");
const { fail, normalize } = require("./change");

// Reads id, URL and name. The api key column is skipped on purpose.
function readCredentials(file) {
  const row = (fs.readFileSync(file, "utf8").split("\n")[1] || "").replace(/\r/g, "");
  const [id = "", , url = "", ...name] = row.split(",");
  let label = name.join(",");
  if (label.startsWith('"')) label = label.slice(1).replace(/"$/, "").replace(/""/g, '"');
  return { id, url, name: label || path.basename(file, ".csv"), file };
}

function resolveTenant(wanted) {
  const files = fs.existsSync("credentials") ? fs.readdirSync("credentials") : [];
  const tenants = files.filter((f) => f.endsWith(".csv")).map((f) => readCredentials(`credentials/${f}`));
  if (!tenants.length) fail("No credentials: copy the CSV from the portal to credentials/.");

  const matches = (needle) =>
    tenants.filter(
      (t) =>
        t.id === needle ||
        normalize(`${t.name} ${path.basename(t.file, ".csv")}`).includes(normalize(needle)),
    );
  let found = tenants;
  if (wanted) found = matches(wanted);
  else if (tenants.length > 1 && process.env.TUCATALOGO_NEGOCIO) found = matches(process.env.TUCATALOGO_NEGOCIO);
  if (found.length !== 1) {
    const list = tenants.map((t) => `  ${t.name}  (${t.id})`).join("\n");
    fail(`Choose exactly one tenant with --tenant <id|name>:\n${list}`);
  }

  const tenant = found[0];
  if (!/^[\w-]+$/.test(tenant.id)) fail("The tenant id is missing or not valid.");
  if (!tenant.url.startsWith("https://")) {
    fail(`${tenant.file} has no valid API URL: create a new api key in the portal and download its CSV.`);
  }
  tenant.stack = new URL(tenant.url).hostname.replace(/^api\./, "").split(".")[0];
  return tenant;
}

module.exports = { resolveTenant };
