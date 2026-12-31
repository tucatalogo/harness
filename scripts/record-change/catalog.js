// The catalog page: the one built with blocks. It is <tenant>.tucatalogo.co,
// or /go on the own domain of a custom ecommerce (never its home page).
// Reading, checking and showing it is different from any other entity: there
// is only one per tenant, and saving replaces the whole list of blocks.

const { fail, isObject, oneLine } = require("./change");

const MAX_PRODUCT_LOOKUPS = 60;
const MAX_TEXT = 100;
const MAX_DESCRIPTION = 500;
const MODES = { feed: "Feed", catalog: "Catálogo", segments: "Bloques", mix: "Mixto" };
// Modes that only take a couple of link blocks: getting there from another
// mode makes the API drop the blocks.
const LINKS_ONLY_MODES = ["feed", "catalog"];
const BLOCKS = {
  text: "Texto",
  productsCarousel: "Carrusel de productos",
  links: "Enlaces",
  banners: "Banners",
  lines: "Líneas",
  testimonials: "Testimonios",
  markdown: "Texto con formato",
  divider: "Separador",
  search: "Buscador",
  location: "Ubicación",
  media: "Redes sociales",
  plain_text: "Texto",
  plain_product: "Productos escritos a mano",
  plain_link: "Enlaces",
  plain_banner: "Banners",
  plain_testimonials: "Testimonios",
};
// Blocks that are read with their content inside and saved only with its ids.
const REFERENCES = {
  productsCarousel: { read: "products", saved: "productIds", key: "id", label: "name", unnamed: "producto" },
  links: { read: "links", saved: "linkIds", key: "id", label: "title", unnamed: "enlace" },
  banners: { read: "links", saved: "linkIds", key: "id", label: "title", unnamed: "enlace" },
  lines: { read: "lines", saved: "lineSlugs", key: "slug", label: "name", unnamed: "línea" },
};

// Everything else that can be saved, and is kept in workflow/ as it was.
const FIELDS_READ = [
  "displayMode",
  "stackColors",
  "showSearchBar",
  "productItemDesign",
  "headerDesign",
  "businessName",
  "businessDescription",
  "logoIconUrl",
  "logoHorizontalUrl",
  "socialNetworks",
];
const LABELS = {
  showSearchBar: "Buscador",
  productItemDesign: "Tarjetas de producto",
  headerDesign: "Encabezado",
  businessName: "Nombre del negocio",
  businessDescription: "Descripción del negocio",
  logoIconUrl: "Logo",
  logoHorizontalUrl: "Logo horizontal",
  socialNetworks: "Redes",
};
const COLORS = {
  primary: "Color primario",
  secondary: "Color secundario",
  emphasis: "Color de énfasis",
  background: "Color de fondo",
  details: "Color de detalles",
  text: "Color del texto",
  backgroundImageUrl: "Imagen de fondo",
};
const PROFILE_FIELDS = ["businessName", "businessDescription", "logoIconUrl", "logoHorizontalUrl", "socialNetworks"];

const modeLabel = (mode) => (MODES[mode] ? `${MODES[mode]} (\`${mode}\`)` : String(mode));
const nameKey = (saved, id) => `${saved}:${id}`;

// The form in which a block is saved, without empty fields. What stays in
// workflow/ is this one, so it can be sent back to undo a change.
function toStored(block) {
  const { id, type, style } = block;
  const reference = REFERENCES[type];
  let stored = block;
  if (reference) {
    stored = { id, type, style, [reference.saved]: (block[reference.read] || []).map((item) => item[reference.key]) };
  } else if (type === "text") {
    stored = {
      id,
      type,
      style,
      title: block.title || undefined,
      text: block.text || undefined,
      imageId: style === "titleImage" ? block.imageId : undefined,
      fontFamily: block.fontFamily || undefined,
    };
  } else if (type === "testimonials") {
    const items = (block.items || []).map((item) => ({
      id: item.id,
      name: item.name,
      quote: item.quote,
      imageId: item.imageId || undefined,
    }));
    stored = { id, type, style, items };
  }
  return JSON.parse(JSON.stringify(stored));
}

// Compares without caring about the order of the fields.
function canonical(value) {
  if (Array.isArray(value)) return value.map(canonical);
  if (!isObject(value)) return value;
  return Object.fromEntries(
    Object.keys(value)
      .sort()
      .map((key) => [key, canonical(value[key])]),
  );
}
const sameBlock = (a, b) => JSON.stringify(canonical(a)) === JSON.stringify(canonical(b));

// Each check returns what is wrong, or nothing. They are only the ones that
// avoid a surprise: the API validates the rest.
const checkText = (value) => (typeof value === "string" ? "" : "must be a text");

const REQUESTS = {
  "PATCH /api/catalog": {
    displayMode: (value) => (MODES[value] ? "" : `must be one of: ${Object.keys(MODES).join(", ")}`),
    segments: checkBlocks,
    stackColors: (value) => (isObject(value) ? "" : 'must be an object, for example {"primary":"#132660"}'),
    showSearchBar: (value) => (typeof value === "boolean" ? "" : "must be true or false"),
    productItemDesign: checkText,
    headerDesign: checkText,
  },
  "PATCH /api/catalog/profile": {
    businessName: checkText,
    businessDescription: (value) =>
      checkText(value) || (value.trim().length > MAX_DESCRIPTION ? `can have up to ${MAX_DESCRIPTION} characters` : ""),
    logoIconUrl: checkText,
    logoHorizontalUrl: checkText,
    socialNetworks: (value) =>
      Array.isArray(value) && value.every((item) => isObject(item) && item.network && item.url)
        ? ""
        : 'must be the whole list: [{"network":"instagram","url":"https://..."}]',
  },
};

function checkBlocks(blocks) {
  if (!Array.isArray(blocks) || !blocks.every(isObject)) return "must be a list with every block of the page";
  for (const block of blocks) {
    const reference = REFERENCES[block.type];
    if (reference && !Array.isArray(block[reference.saved])) {
      return (
        `has a "${block.type}" block without ${reference.saved}: blocks are not saved as the API reads them.\n` +
        "See references/catalogo.md in the tucatalogo-api skill"
      );
    }
  }
  return "";
}

function checkCatalogChange({ method, url, body }) {
  const request = `${method} ${url.split("?")[0].replace(/\/+$/, "")}`;
  const fields = REQUESTS[request];
  if (!fields) fail(`The catalog page only has ${Object.keys(REQUESTS).join(" and ")}.`);
  const sent = isObject(body) ? Object.entries(body) : [];
  if (!sent.length) fail(`The body needs at least one of: ${Object.keys(fields).join(", ")}.`);
  for (const [field, value] of sent) {
    if (!fields[field]) {
      const other = Object.keys(REQUESTS).find((name) => REQUESTS[name][field]);
      fail(
        other
          ? `${field} is saved with ${other}.`
          : `${request} does not accept ${field}. It accepts: ${Object.keys(fields).join(", ")}.`,
      );
    }
    const problem = fields[field](value);
    if (problem) fail(`${field} ${problem}.`);
  }
}

// callApi is a parameter so this file does not depend on api.js.
function readCatalog(callApi, tenant) {
  const page = callApi(tenant, "GET", "/api/catalog");
  if (page.status === 404) {
    fail(
      "This platform does not have /api/catalog yet.\n" +
        "The page is edited in the portal: Mi catálogo → Editor de catálogo.",
    );
  }
  if (page.status === 403) {
    fail("The api key cannot read the catalog page: it needs the page:GetCatalog permission.");
  }
  // Never goes ahead blind: saving replaces the whole page.
  if (!page.ok || !isObject(page.data)) {
    fail(`Could not read the catalog page (HTTP ${page.status || "no response"}). ${page.error}`.trim());
  }
  const segments = page.data.segments || [];
  const names = {};
  for (const block of segments) {
    const reference = REFERENCES[block.type];
    if (!reference) continue;
    for (const item of block[reference.read] || []) {
      names[nameKey(reference.saved, item[reference.key])] = item[reference.label];
    }
  }
  const data = { segments: segments.map(toStored) };
  for (const field of FIELDS_READ) {
    if (page.data[field] !== undefined && page.data[field] !== null) data[field] = page.data[field];
  }
  return { data, names };
}

function readCatalogUrl(callApi, tenant) {
  const { ok, data } = callApi(tenant, "GET", "/api/api-keys/me");
  return (ok && isObject(data) && data.catalogUrl) || "";
}

// Looks up the products that are not on the page yet, to show their name.
function addProductNames(callApi, tenant, names, body) {
  const wanted = new Set((body.segments || []).flatMap((block) => block.productIds || []));
  const unknown = [...wanted].filter((id) => !(nameKey("productIds", id) in names));
  for (const id of unknown.slice(0, MAX_PRODUCT_LOOKUPS)) {
    const { ok, status, data } = callApi(tenant, "GET", `/api/products/${id}`);
    if (ok && isObject(data) && data.name) names[nameKey("productIds", id)] = data.name;
    else if (status === 404) names[nameKey("productIds", id)] = `⚠️ no existe el producto ${id}`;
  }
}

function describeBlock(block, names) {
  const listed = (list) => list.map(oneLine).join(", ") || "(vacío)";
  const reference = REFERENCES[block.type];
  if (reference) {
    const { saved, unnamed } = reference;
    return listed((block[saved] || []).map((id) => names[nameKey(saved, id)] || `${unnamed} ${id}`));
  }
  if (block.type === "media" && block.items) return listed(block.items.map(({ link }) => link));
  const inside = block.products || block.links || block.items;
  if (inside) return listed(inside.map((item) => item.name || item.title));
  const fields = [block.title, block.text, block.content, block.mapsLink, block.link];
  const text = fields.filter(Boolean).map(oneLine).join(" — ");
  return (text.length > MAX_TEXT ? `${text.slice(0, MAX_TEXT)}…` : text) || "—";
}

// The page as it will be, block by block, and then what is removed.
function previewBlocks(before, after, names, markdownTable) {
  const old = new Map(before.map((block) => [block.id, block]));
  const stays = after.filter(({ id }) => id && old.has(id)).map(({ id }) => id);
  // A block moved if it lost its place among the ones that stay.
  const places = before.map(({ id }) => id).filter((id) => stays.includes(id));
  const kind = ({ type, style }) => `${BLOCKS[type] || type}${style ? ` (${style})` : ""}`;

  const rows = after.map((block, i) => {
    const content = describeBlock(block, names);
    if (!stays.includes(block.id)) return [i + 1, kind(block), content, "➕ Nuevo"];
    const previous = old.get(block.id);
    const changes = [];
    let shown = content;
    if (!sameBlock(previous, block)) {
      changes.push("✏️ Cambia");
      const was = [];
      if (kind(previous) !== kind(block)) was.push(kind(previous));
      if (describeBlock(previous, names) !== content) was.push(describeBlock(previous, names));
      if (was.length) shown = `${content} (antes: ${was.join(", ")})`;
    }
    if (places.indexOf(block.id) !== stays.indexOf(block.id)) changes.push("↕️ Se mueve");
    return [i + 1, kind(block), shown, changes.join(", ") || "Igual"];
  });
  for (const block of before) {
    if (!stays.includes(block.id)) rows.push(["—", kind(block), describeBlock(block, names), "➖ **Se quita**"]);
  }
  const intro = `**Así queda la página** (de ${before.length} a ${after.length} bloques)`;
  return rows.length ? `${intro}\n\n${markdownTable(["#", "Bloque", "Contenido", "Cambio"], rows)}` : intro;
}

function showValue(field, value) {
  if (value === undefined || value === null || value === "") return "(vacío)";
  if (typeof value === "boolean") return value ? "Sí" : "No";
  if (field === "socialNetworks") return value.map(({ network, url }) => `${network}: ${url}`).join("<br>") || "(vacío)";
  return oneLine(value);
}

// Before and after of the simple fields. Colors are sent one by one: the ones
// that are not sent stay as they are.
function fieldRows(page, body) {
  const rows = [];
  const add = (label, field, from, to) => {
    const [before, after] = [showValue(field, from), showValue(field, to)];
    rows.push([label, before, before === after ? "ya está así" : after]);
  };
  for (const [field, value] of Object.entries(body)) {
    if (field === "stackColors") {
      for (const [color, to] of Object.entries(value)) {
        add(COLORS[color] || color, color, (page.stackColors || {})[color], to);
      }
    } else if (LABELS[field]) {
      add(LABELS[field], field, page[field], value);
    }
  }
  return rows;
}

function previewCatalog(items, markdownTable) {
  const parts = [];
  let page = items[0].before;
  for (const { body, names } of items) {
    if (body.displayMode) {
      const [from, to] = [page.displayMode, body.displayMode];
      parts.push(
        from === to
          ? `**Modo:** ya está en ${modeLabel(from)}`
          : `**Modo:** de ${modeLabel(from)} a ${modeLabel(to)}`,
      );
      // With blocks in the same request, the API keeps those.
      if (!body.segments && !LINKS_ONLY_MODES.includes(from) && LINKS_ONLY_MODES.includes(to)) {
        parts.push(
          `⚠️ **Se quitan los bloques que tiene hoy la página (${page.segments.length})**: ` +
            "este modo deja uno solo, con los enlaces del negocio.",
        );
        page = { ...page, segments: [] };
      }
    }
    const rows = fieldRows(page, body);
    if (rows.length) parts.push(markdownTable(["Campo", "Antes", "Después"], rows));
    if (body.segments) parts.push(previewBlocks(page.segments, body.segments, names, markdownTable));
    page = { ...page, ...body, stackColors: { ...page.stackColors, ...body.stackColors } };
  }
  const fields = items.flatMap(({ body }) => Object.keys(body));
  if (fields.includes("businessName")) {
    parts.push("⚠️ El nombre del negocio también sale en los avisos de los pedidos.");
  }
  if (fields.some((field) => !PROFILE_FIELDS.includes(field))) {
    parts.push("Para volver a como estaba: portal, **Mi catálogo → Editor de catálogo → Historial de versiones**.");
  }
  if (fields.some((field) => PROFILE_FIELDS.includes(field))) {
    parts.push("El perfil del negocio no queda en el historial de versiones: para devolverlo hay que escribir otra vez lo de antes.");
  }
  return parts.join("\n\n");
}

module.exports = { addProductNames, checkCatalogChange, previewCatalog, readCatalog, readCatalogUrl, toStored };
