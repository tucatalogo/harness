#!/usr/bin/env node
// Makes ONE request to a tenant and records it in workflow/<tenant-id>/.
// The steps, in order. Run it with --help to see how to use it.

const fs = require("fs");
const path = require("path");
const { callApi, checkTools, readEntity } = require("./api");
const { addProductNames, checkCatalogChange, readCatalogUrl } = require("./catalog");
const { describeTarget, fail, isObject, oneLine } = require("./change");
const { parseArgs, readChanges } = require("./input");
const { defaultTitle, renderPreview, renderSummary } = require("./preview");
const { createRecordFile, renderRecord } = require("./record");
const { resolveTenant } = require("./tenant");

const MAX_FAILURES_IN_A_ROW = 3;
const HELP = `Makes ONE request to a tenant and records it in
workflow/<tenant-id>/<date>-<action>-<entity>-<name>.md

A request is one change, or a list of changes with the same purpose:
same action (create, update or delete) on the same kind of entity.

Usage:
  node scripts/record-change/main.js [options] METHOD PATH [JSON_BODY] [--yes]
  node scripts/record-change/main.js [options] --title <text> --list <file|-> [--yes]

Without --yes it only shows what would change, ready to be approved.

The list is a JSON array ("-" reads it from standard input):
  [{"method":"PUT","path":"/api/products/12/prices","body":{"price":9000}}]

Options:
  --title <text>       What the request is about, in the user's words
  --list <file|->      Several changes in one request
  --tenant <id|name>   Which tenant, when credentials/ has several
  --reason <text>      Why (optional)
  --without-before     Go ahead even if the current data cannot be read
  --yes                Make the change

The catalog page (/go in a custom ecommerce) has two requests. Send only the
fields that change; the ones not sent stay as they are.
  PATCH /api/catalog           design: displayMode, segments, stackColors,
                               showSearchBar, productItemDesign, headerDesign
  PATCH /api/catalog/profile   businessName, businessDescription, logoIconUrl,
                               logoHorizontalUrl, socialNetworks
Two fields are lists that are saved whole, with the items that do not change
too: segments and socialNetworks. Both requests can go in one list.

In a list, one failure does not stop the rest. It stops after 3 failures
in a row, or when the api key is rejected.`;

const args = process.argv.slice(2);
if (!args.length || args.includes("--help") || args.includes("-h")) {
  console.log(HELP);
  process.exit(args.length ? 0 : 1);
}

const options = parseArgs(args);
const changes = readChanges(options);

// From here on, paths are relative to the root of the repo.
process.chdir(path.join(__dirname, "..", ".."));
checkTools();

const targets = changes.map(describeTarget);
const { action, entity } = targets[0];
if (targets.some((target) => target.action !== action || target.entity !== entity)) {
  fail(
    "One request, one purpose: every change in the list must be the same action on the same kind of entity.\n" +
      "Split it into separate requests.",
  );
}
if (entity === "catalog") changes.forEach(checkCatalogChange);
const tenant = resolveTenant(options.tenant);
const now = new Date();

const items = changes.map((change, i) => {
  const item = { ...change, target: targets[i], notes: [], status: "pending" };
  if (action !== "created") {
    const current = readEntity(tenant, item.target);
    item.before = current.data;
    item.names = current.names;
    item.partial = current.partial;
    if (!item.before) item.notes.push("the data before the change could not be read");
    if (item.partial) item.notes.push("the API only returns part of this entity, so the data before may be incomplete");
  }
  const source = item.before || (isObject(item.body) ? item.body : {});
  item.target.name = source.name || source.title || item.target.label || "unnamed";
  item.target.slug = source.slug || source.name || source.title || item.target.label;
  return item;
});

if (entity === "catalog") {
  const url = readCatalogUrl(callApi, tenant);
  for (const item of items) {
    item.target.name = `la página del catálogo${url ? ` (${url})` : ""}`;
    item.target.slug = item.target.label;
    addProductNames(callApi, tenant, item.names, item.body);
  }
}

const unread = items.filter((item) => action !== "created" && !item.before);
if (unread.length && !options.withoutBefore) {
  fail(
    `Nothing was changed: could not read the current data of ${entity}: ${unread.map((item) => item.target.label).join(", ")}.\n` +
      "Check that it exists, or repeat with --without-before to go ahead without that data.",
  );
}

const [first] = items;
const title = options.title ? oneLine(options.title) : defaultTitle(action, entity, first.target.name);
const request = { now, tenant, action, entity, items, options, title };

if (!options.yes) {
  console.log(renderPreview(request));
  process.exit(0);
}

// The record is written first: if it cannot be saved, nothing is changed.
const slug = items.length === 1 ? first.target.slug : title;
const file = createRecordFile(now, tenant, { action, entity, slug }, renderRecord(request));
const save = () => fs.writeFileSync(file, renderRecord(request));

function applyChange(item) {
  const { target, body } = item;
  const response = callApi(tenant, item.method, item.url, body);
  item.response = response;
  if (!response.ok) {
    item.status = response.status ? "failed" : "unknown";
    if (!response.status) item.notes.push("no response from the API: the change may or may not have been applied");
    const message = isObject(response.data) && response.data.message;
    item.error = oneLine(message ? [].concat(message).join(", ") : response.text || response.error).slice(0, 300);
    if (item.error) item.notes.push(`error: ${item.error}`);
    return;
  }
  item.status = "ok";
  if (action === "created" && isObject(response.data)) {
    target.label = String(response.data.slug || response.data.id || "");
  }
  if (action === "updated" && item.before) {
    const readTarget = { ...target };
    // Renaming a slug moves the entity to a new address.
    if (item.before.slug === target.id && isObject(body) && body.slug) readTarget.id = body.slug;
    item.after = readEntity(tenant, readTarget).data;
    if (!item.after) item.notes.push("could not read the data after the change; After shows what was sent");
  }
}

let failuresInARow = 0;
for (const [i, item] of items.entries()) {
  applyChange(item);
  save();
  if (item.after) {
    // A later change to the same entity starts from this result.
    for (const later of items.slice(i + 1)) if (later.target.id === item.target.id) later.before = item.after;
  }
  failuresInARow = item.status === "ok" ? 0 : failuresInARow + 1;
  const keyRejected = [401, 403].includes(item.response.status);
  // It is one page: if a part fails, the rest was approved with it.
  const pageFailed = entity === "catalog" && item.status !== "ok";
  if (keyRejected || pageFailed || failuresInARow >= MAX_FAILURES_IN_A_ROW) {
    for (const later of items.slice(i + 1)) later.status = "not attempted";
    break;
  }
}
save();

console.log(renderSummary({ ...request, file }));
process.exit(items.every((item) => item.status === "ok") ? 0 : 1);
