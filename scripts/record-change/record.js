// The Markdown file that stays in workflow/<tenant-id>/.

const fs = require("fs");
const path = require("path");
const { UNKNOWN, changedRows, isObject, normalize, oneLine, requestedRows } = require("./change");
const { capital, markdownTable } = require("./preview");

const LONG_VALUE = 200;

function show(value) {
  if (value === UNKNOWN) return "(unknown)";
  if (value === undefined || value === null || value === "") return "(empty)";
  return typeof value === "string" ? value : JSON.stringify(value);
}

// Rows are [name, field, ...values]. Long values go in full below the table.
function renderTable(headers, rows) {
  const details = [];
  const cell = (row, i) => {
    const text = show(row[i]);
    if (text.length <= LONG_VALUE && !/[\r\n]/.test(text)) return text;
    const longestFence = Math.max(2, ...(text.match(/`+/g) || []).map((run) => run.length));
    const fence = "`".repeat(longestFence + 1);
    const place = [...row.slice(0, headers.indexOf("Field")), row[headers.indexOf("Field")]].join(" / ");
    details.push(`### ${place}: ${headers[i].toLowerCase()}\n\n${fence}\n${text}\n${fence}`);
    return "(see below)";
  };
  const cells = rows.map((row) => row.map((_, i) => cell(row, i)));
  return [markdownTable(headers, cells), ...details].join("\n\n");
}

const pad = (n) => String(n).padStart(2, "0");

function itemRows({ target, before, after, body, status, response }) {
  if (target.action === "deleted") return Object.entries(before || {});
  if (target.action === "created") {
    const sent = Object.entries(isObject(body) ? body : {});
    const { id, slug } = (status === "ok" && isObject(response.data) && response.data) || {};
    const given = Object.entries({ id, slug }).filter(([f, v]) => v !== undefined && !sent.some(([g]) => g === f));
    return [...given, ...sent];
  }
  return status === "ok" ? changedRows(before, after, body) : requestedRows(before, body);
}

function itemResult({ status, response }) {
  return response && response.status ? `${status} (HTTP ${response.status})` : status;
}

function renderRecord({ now, tenant, action, entity, items, options, title }) {
  const single = items.length === 1;
  const [first] = items;
  const date = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`;
  const done = items.filter((item) => item.status === "ok").length;
  const lines = [
    `# ${title}`,
    "",
    `- Date: ${date}`,
    `- Stack: ${tenant.stack}`,
    `- Tenant: ${tenant.name ? `${tenant.name} (${tenant.id})` : tenant.id}`,
    `- Action: ${action}`,
  ];
  if (single) {
    lines.push(`- Entity: ${entity} / ${first.target.label || "(new)"}`, `- Request: ${first.method} ${first.url}`);
    lines.push(`- Result: ${itemResult(first)}`);
  } else {
    lines.push(`- Entity: ${entity} (${items.length})`, `- Result: ${done} of ${items.length} ok`);
  }
  if (options.reason) lines.push(`- Reason: ${oneLine(options.reason)}`);
  for (const { target, notes } of items) {
    for (const note of notes) lines.push(`- Note: ${single ? "" : `${oneLine(target.name)}: `}${note}`);
  }
  lines.push("");

  const valueHeaders = { created: ["Value"], deleted: ["Before"], updated: ["Before", "After"] }[action];
  if (single) {
    const headers = ["Field", ...valueHeaders];
    if (action === "updated" && ["failed", "unknown"].includes(first.status)) headers[2] = "Attempted";
    const rows = itemRows(first);
    lines.push(rows.length ? renderTable(headers, rows) : "No field changes were detected.");
  } else if (action === "updated") {
    const rows = items.flatMap((item) => {
      const name = oneLine(item.target.name);
      const changes = itemRows(item);
      if (!changes.length) return [[name, "(no changes detected)", "-", "-", itemResult(item)]];
      return changes.map(([field, ...values]) => [name, field, ...values, itemResult(item)]);
    });
    lines.push("After is what was requested when the result is not ok.", "");
    lines.push(renderTable([capital(entity), "Field", ...valueHeaders, "Result"], rows));
  } else {
    for (const item of items) {
      const rows = itemRows(item);
      lines.push(`## ${oneLine(item.target.name)}`, "", `- Entity: ${entity} / ${item.target.label || "(new)"}`);
      lines.push(`- Request: ${item.method} ${item.url}`, `- Result: ${itemResult(item)}`, "");
      lines.push(rows.length ? renderTable(["Field", ...valueHeaders], rows) : "No data.", "");
    }
  }
  return `${lines.join("\n").trimEnd()}\n`;
}

// Never overwrites: a second record with the same name gets -2, -3...
function createRecordFile(now, tenant, { action, entity, slug: rawSlug }, content) {
  const folder = path.join("workflow", tenant.id);
  fs.mkdirSync(folder, { recursive: true });
  const slug =
    normalize(String(rawSlug)).replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "unnamed";
  const stamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}`;
  const base = `${stamp}-${action}-${entity}-${slug}`;
  for (let n = 1; ; n++) {
    const file = path.join(folder, `${base}${n > 1 ? `-${n}` : ""}.md`);
    try {
      fs.writeFileSync(file, content, { flag: "wx" });
      return file;
    } catch (error) {
      if (error.code !== "EEXIST") throw error;
    }
  }
}

module.exports = { createRecordFile, renderRecord };
