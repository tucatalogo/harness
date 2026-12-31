// What the user reads: before approving and when it is done. In Spanish.

const { previewCatalog } = require("./catalog");
const { UNKNOWN, isObject, oneLine, requestedRows, same } = require("./change");

const LABELS = {
  product: ["producto", "productos"],
  line: ["línea", "líneas"],
  collection: ["colección", "colecciones"],
  blog: ["blog", "blogs"],
  order: ["pedido", "pedidos"],
  brand: ["marca", "marcas"],
  reference: ["referencia", "referencias"],
  catalog: ["cambio en la página del catálogo", "cambios en la página del catálogo"],
};
const ACTIONS = {
  created: { icon: "➕", verb: "Crear" },
  updated: { icon: "✏️", verb: "Modificar" },
  deleted: { icon: "🗑️", verb: "Borrar" },
};
const FIELDS = {
  name: "Nombre",
  title: "Título",
  slug: "Dirección (slug)",
  price: "Precio",
  priceOffer: "Precio de oferta",
  cost: "Costo",
  stock: "Unidades",
  content: "Contenido",
  summary: "Resumen",
  active: "Publicado",
  highlighted: "Destacado",
  keywords: "Keywords",
  features: "Características",
  faqs: "Preguntas frecuentes",
  tags: "Etiquetas",
  images: "Imágenes",
  references: "Variantes",
  collections: "Colecciones",
  brands: "Marcas",
  filters: "Filtros",
  lineSlug: "Línea",
  brandSlug: "Marca",
  parentSlug: "Línea principal",
  type: "Tipo",
  sku: "SKU",
  size: "Talla",
  color: "Color",
};
const PREVIEW_LENGTH = 100;
const MAX_COLUMNS = 6;

const capital = (text) => text[0].toUpperCase() + text.slice(1);
const fieldLabel = (field) => FIELDS[field] || field;
const entityLabel = (entity, count) => (LABELS[entity] || [entity, entity])[count === 1 ? 0 : 1];
const count = (entity, n) => `${n} ${entityLabel(entity, n)}`;

function friendly(value) {
  if (value === UNKNOWN) return "(no se puede leer)";
  if (value === undefined || value === null || value === "") return "(vacío)";
  if (typeof value === "boolean") return value ? "Sí" : "No";
  if (typeof value === "number") return value.toLocaleString("es-CO", { useGrouping: true });
  if (Array.isArray(value)) {
    if (!value.length) return "(vacío)";
    return value.map((item) => (isObject(item) ? item.name || item.slug || JSON.stringify(item) : String(item))).join(", ");
  }
  return oneLine(typeof value === "string" ? value : JSON.stringify(value));
}

function shorten(text, start = 0) {
  const from = start + PREVIEW_LENGTH >= text.length ? Math.max(0, text.length - PREVIEW_LENGTH) : start;
  const part = text.slice(from, from + PREVIEW_LENGTH);
  return `${from > 0 ? "…" : ""}${part}${from + PREVIEW_LENGTH < text.length ? "…" : ""}`;
}

// Long texts are shown from where they start to differ.
function friendlyPair(before, after) {
  let a = friendly(before);
  let b = friendly(after);
  if (a === b && before !== UNKNOWN && !same(before, after)) {
    a = oneLine(JSON.stringify(before) || "(vacío)");
    b = oneLine(JSON.stringify(after) || "(vacío)");
  }
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  const start = Math.max(0, i - 20);
  return [shorten(a, start), shorten(b, start)];
}

function markdownTable(headers, rows) {
  const line = (cells) => `| ${cells.map((cell) => String(cell).replace(/\|/g, "\\|")).join(" | ")} |`;
  return [line(headers), `|${headers.map(() => "---").join("|")}|`, ...rows.map(line)].join("\n");
}

// Two list items are the same one when they share slug or id.
function itemKey(item) {
  if (!isObject(item)) return String(item);
  if (item.slug !== undefined) return String(item.slug);
  return item.id !== undefined ? `#${item.id}` : JSON.stringify(item);
}

function itemLabel(item) {
  if (!isObject(item)) return oneLine(item);
  if (item.question) return oneLine(`${item.question} → ${item.answer || "(sin respuesta)"}`);
  if (item.name && ["string", "number"].includes(typeof item.value)) return oneLine(`${item.name}: ${item.value}`);
  return oneLine(item.name || item.slug || (item.id !== undefined ? `#${item.id}` : JSON.stringify(item)));
}

const joinItems = (items) => {
  const labels = items.map(itemLabel);
  return labels.join(labels.some((label) => label.includes(",")) ? " · " : ", ");
};

// Lists show what is added, removed and kept, always in full.
function previewList(name, field, before, after) {
  const label = fieldLabel(field);
  if (!Array.isArray(before)) {
    const note = before === UNKNOWN ? "(no se puede leer cómo estaba)" : "(estaba vacío)";
    return `**${name}** · ${label} ${note}\n\n${markdownTable(["", label], [["➕ **Agregar**", joinItems(after) || "(vacío)"]])}`;
  }
  const old = new Map(before.map((item) => [itemKey(item), item]));
  const next = new Set(after.map(itemKey));
  const isEdited = (item) => {
    const previous = old.get(itemKey(item));
    return (
      isObject(item) &&
      isObject(previous) &&
      Object.keys(item).some((k) => typeof item[k] === typeof previous[k] && !same(item[k], previous[k]))
    );
  };
  const common = after.filter((item) => old.has(itemKey(item)));
  const named = (item) => (isObject(item) && !item.name ? old.get(itemKey(item)) : item);
  const groups = [
    ["➕ **Agregar**", after.filter((item) => !old.has(itemKey(item)))],
    ["➖ **Quitar**", before.filter((item) => !next.has(itemKey(item)))],
    ["✏️ **Cambian**", common.filter(isEdited).map(named)],
    ["**Se quedan**", common.filter((item) => !isEdited(item)).map(named)],
  ].filter(([, items]) => items.length);
  const onlyOrder = groups.length === 1 && common.length === before.length && !common.some(isEdited);
  const note = onlyOrder ? ", solo cambia el orden" : "";
  const rows = groups.map(([heading, items]) => [heading, joinItems(items)]);
  return `**${name}** · ${label} (de ${before.length} a ${after.length}${note})\n\n${markdownTable(["", label], rows)}`;
}

function previewUpdates(heading, items) {
  const rows = [];
  const lists = [];
  for (const { target, before, body } of items) {
    const name = oneLine(target.name);
    const changes = requestedRows(before, body).filter(([, old, value]) => !same(old, value));
    if (!changes.length) rows.push([name, "—", "ya está así", "sin cambios"]);
    let shown = name;
    for (const [field, old, value] of changes) {
      if (Array.isArray(value)) {
        lists.push(previewList(name, field, old, value));
      } else {
        rows.push([shown, fieldLabel(field), ...friendlyPair(old, value)]);
        shown = "";
      }
    }
  }
  const table = rows.length ? [markdownTable([heading, "Campo", "Antes", "Después"], rows)] : [];
  return [...table, ...lists].join("\n\n");
}

function previewTable(action, entity, items) {
  if (entity === "catalog") return previewCatalog(items, markdownTable);
  const heading = capital(entityLabel(entity, 1));
  if (action === "deleted") {
    return markdownTable([heading, "Identificador"], items.map(({ target }) => [oneLine(target.name), target.label]));
  }
  if (action === "updated") return previewUpdates(heading, items);
  const bodies = items.map(({ body }) => (isObject(body) ? body : {}));
  if (items.length === 1) {
    return markdownTable(
      ["Campo", "Valor"],
      Object.entries(bodies[0]).map(([field, value]) => [
        fieldLabel(field),
        Array.isArray(value) ? joinItems(value) || "(vacío)" : shorten(friendly(value)),
      ]),
    );
  }
  const fields = [...new Set(bodies.flatMap((body) => Object.keys(body)))];
  const shown = fields.slice(0, MAX_COLUMNS);
  const table = markdownTable(
    shown.map(fieldLabel),
    bodies.map((body) => shown.map((field) => (field in body ? shorten(friendly(body[field])) : "—"))),
  );
  const hidden = fields.slice(MAX_COLUMNS).map(fieldLabel);
  return hidden.length ? `${table}\n\nTambién se llenan: ${hidden.join(", ")}.` : table;
}

const defaultTitle = (action, entity, name) =>
  entity === "catalog"
    ? "Cambio en la página del catálogo"
    : `${ACTIONS[action].verb} ${entityLabel(entity, 1)}: ${oneLine(name)}`;

function renderPreview({ tenant, action, entity, items, options, title }) {
  const { icon, verb } = ACTIONS[action];
  const lines = [
    `## ${icon} ${title}`,
    "",
    `**Tenant:** ${tenant.name || tenant.id} · **Stack:** ${tenant.stack}`,
    `**Qué se hará:** ${verb.toLowerCase()} ${entity === "catalog" ? oneLine(items[0].target.name) : count(entity, items.length)}`,
  ];
  if (options.reason) lines.push(`**Por qué:** ${oneLine(options.reason)}`);
  lines.push("", previewTable(action, entity, items), "");
  const unread = items.filter(({ target, before }) => target.action !== "created" && !before).length;
  if (unread) lines.push(`⚠️ No se pudo leer cómo está hoy: ${count(entity, unread)}.`, "");
  if (items.some(({ partial }) => partial)) {
    lines.push("⚠️ La API no deja leer el contenido de los blogs: no quedará guardado cómo estaba antes.", "");
  }
  lines.push("Todavía no se ha cambiado nada.");
  return lines.join("\n");
}

function renderSummary({ action, entity, items, title, file }) {
  const done = items.filter((item) => item.status === "ok");
  const participle = { created: "Creado", updated: "Modificado", deleted: "Borrado" }[action];
  const lines = [
    `## ${done.length === items.length ? "✅" : "⚠️"} ${title}`,
    "",
    `**${participle}:** ${done.length} de ${count(entity, items.length)}`,
  ];
  if (action === "created" && done.length) {
    lines.push("", ...done.map(({ target }) => `- ${oneLine(target.name)} (${target.label || "sin identificador"})`));
  }
  const groups = [
    ["failed", "Fallaron"],
    ["unknown", "La API no respondió; hay que revisar si quedaron"],
    ["not attempted", "No se intentaron"],
  ];
  for (const [status, label] of groups) {
    const group = items.filter((item) => item.status === status);
    if (!group.length) continue;
    lines.push("", `**${label}:**`);
    lines.push(...group.map(({ target, error }) => `- ${oneLine(target.name)}${error ? `: ${error}` : ""}`));
  }
  lines.push("", `**Registro:** ${file.replace(/\\/g, "/")}`);
  return lines.join("\n");
}

module.exports = { capital, defaultTitle, markdownTable, renderPreview, renderSummary };
