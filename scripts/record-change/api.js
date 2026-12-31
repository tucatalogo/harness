// Talks to the API, always through tc-api.sh (tucatalogo-api skill).

const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawnSync } = require("child_process");
const { readCatalog } = require("./catalog");
const { fail, isObject } = require("./change");

let tcApi;
let bash;

function findTcApi() {
  if (tcApi) return tcApi;
  const folders = [".claude", ".agents", path.join(os.homedir(), ".claude"), path.join(os.homedir(), ".agents")];
  const candidates = folders.map((folder) => path.join(folder, "skills/tucatalogo-api/scripts/tc-api.sh"));
  if (process.env.TC_API_SCRIPT) candidates.unshift(process.env.TC_API_SCRIPT);
  tcApi = candidates.find((file) => fs.existsSync(file));
  if (!tcApi) fail("tc-api.sh not found. Run: npx skills add tucatalogo/skills");
  tcApi = tcApi.replace(/\\/g, "/");
  return tcApi;
}

// On Windows, plain "bash" can be WSL, so use the one that comes with Git.
function findBash() {
  if (bash) return bash;
  bash = "bash";
  if (process.platform === "win32") {
    const git = spawnSync("git", ["--exec-path"], { encoding: "utf8" });
    // <Git>/mingw64/libexec/git-core -> <Git>/bin/bash.exe
    bash = path.resolve((git.stdout || "").trim(), "../../../bin/bash.exe");
    if (!git.stdout || !fs.existsSync(bash)) fail("Git Bash not found. Install Git: https://git-scm.com");
  }
  return bash;
}

// Stops early, before anything is recorded, if something is not installed.
function checkTools() {
  findTcApi();
  findBash();
}

function callApi(tenant, method, url, body) {
  const args = [findTcApi(), method, url];
  if (body !== undefined) {
    // ASCII only: on Windows, accents in arguments can reach curl broken.
    args.push(
      JSON.stringify(body).replace(
        /[\u007f-\uffff]/g,
        (c) => "\\u" + c.charCodeAt(0).toString(16).padStart(4, "0"),
      ),
    );
  }
  if (method !== "GET") args.push("--yes");
  const env = { ...process.env };
  // Pin the CSV, so tc-api.sh cannot pick a different tenant.
  if (tenant.file) env.TUCATALOGO_CREDENTIALS = tenant.file;
  const run = spawnSync(findBash(), args, { env, encoding: "utf8", maxBuffer: 1 << 28 });
  const output = run.stdout || "";
  const match = output.match(/\n\[HTTP (\d{3})\]\s*$/);
  const status = match ? Number(match[1]) : 0;
  const text = match ? output.slice(0, match.index) : output;
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    data = undefined;
  }
  const error = (run.stderr || "").trim() || (run.error ? run.error.message : "");
  return { status, ok: status >= 200 && status < 300, text, data, error };
}

function readEntity(tenant, target) {
  if (!target.id) return {};
  if (target.collection === "catalog") return readCatalog(callApi, tenant);
  if (target.collection === "blogs") {
    // The API has no GET for one blog: look for it in the list.
    for (let page = 1, pages = 1; page <= pages; page++) {
      const list = callApi(tenant, "GET", `/api/blogs?itemsByPage=100&page=${page}`);
      if (!list.ok || !list.data) return {};
      const blog = (list.data.items || []).find((item) => item.slug === target.id);
      if (blog) return { data: blog, partial: true };
      pages = (list.data.pagination || {}).pagesNumber || 1;
    }
    return {};
  }
  const result = callApi(tenant, "GET", `/api/${target.collection}/${target.id}`);
  return result.ok && isObject(result.data) ? { data: result.data } : {};
}

module.exports = { callApi, checkTools, readEntity };
