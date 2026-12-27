// Reads and checks what was asked for on the command line.

const fs = require("fs");
const { fail } = require("./change");

function parseArgs(args) {
  const options = { positional: [] };
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === "--yes") options.yes = true;
    else if (arg === "--without-before") options.withoutBefore = true;
    else if (["--tenant", "--reason", "--title", "--list"].includes(arg)) {
      if (args[i + 1] === undefined) fail(`${arg} needs a value.`);
      options[arg.slice(2)] = args[++i];
    } else if (arg.startsWith("--")) fail(`Unknown option: ${arg}`);
    else options.positional.push(arg);
  }
  return options;
}

function parseJson(text, label) {
  try {
    return JSON.parse(text.replace(/^\uFEFF/, ""));
  } catch (error) {
    return fail(`${label} is not valid JSON: ${error.message}`);
  }
}

// Git Bash on Windows turns "/api/lines" into "C:/Program Files/Git/api/lines".
function cleanPath(url) {
  return url.replace(/^[A-Za-z]:[\\/].*?[\\/]api[\\/]/, "/api/").replace(/^api\//, "/api/");
}

function checkChange({ method, path: url, body }, label) {
  if (typeof method !== "string" || typeof url !== "string") fail(`${label}needs "method" and "path".`);
  method = method.toUpperCase();
  if (!["POST", "PUT", "PATCH", "DELETE"].includes(method)) {
    fail(`${label}${method} does not change data: use tc-api.sh.`);
  }
  const apiPath = cleanPath(url);
  if (!apiPath.startsWith("/api/")) fail(`${label}PATH must start with /api/`);
  return { method, url: apiPath, body };
}

function readList(file) {
  try {
    return fs.readFileSync(file === "-" ? 0 : file, "utf8");
  } catch (error) {
    return fail(`Could not read the list: ${error.message}`);
  }
}

function readChanges(options) {
  if (options.list === undefined) {
    const [method, url, body, ...rest] = options.positional;
    if (!method || !url || rest.length) fail("Usage: node scripts/record-change/main.js METHOD PATH [JSON_BODY] [--yes]");
    return [checkChange({ method, path: url, body: body ? parseJson(body, "JSON_BODY") : undefined }, "")];
  }
  if (options.positional.length) fail("Use --list or METHOD PATH, not both.");
  if (!options.title) fail("--list needs --title, so it is clear what is being approved.");
  const list = parseJson(readList(options.list), "The list");
  if (!Array.isArray(list) || !list.length) fail("The list must be a JSON array with at least one change.");
  return list.map((change, i) => checkChange(change || {}, `Change ${i + 1}: `));
}

module.exports = { parseArgs, readChanges };
