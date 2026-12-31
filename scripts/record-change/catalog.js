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

function checkCatalogChange({ method, url, body }) {
  const request = `${method} ${url.split("?")[0].replace(/\/+$/, "")}`;
  if (request === "PATCH /api/catalog/display-mode") {
    if (!isObject(body) || !MODES[body.displayMode]) {
      fail(`displayMode must be one of: ${Object.keys(MODES).join(", ")}.`);
    }
    return;
  }
  if (request === "PATCH /api/settings/branding") {
    const fields = isObject(body) ? Object.keys(body) : [];
    if (fields.length !== 1 || typeof body.businessDescription !== "string") {
      fail('The body must be {"businessDescription":"..."}: it is the only field an api key can change there.');
    }
    if (body.businessDescription.trim().length > MAX_DESCRIPTION) {
      fail(`businessDescription can have up to ${MAX_DESCRIPTION} characters.`);
    }
    return;
  }
  if (request !== "PUT /api/catalog/segments") {
    fail(
      "The catalog page only has PATCH /api/catalog/display-mode, PUT /api/catalog/segments " +
        "and PATCH /api/settings/branding.",
    );
  }
  if (!isObject(body) || !Array.isArray(body.segments) || !body.segments.every(isObject)) {
    fail('The body must be {"segments":[...]}, with every block of the page.');
  }
  for (const block of body.segments) {
    const reference = REFERENCES[block.type];
    if (reference && !Array.isArray(block[reference.saved])) {
      fail(
        `A "${block.type}" block needs ${reference.saved}: blocks are not saved as the API reads them.\n` +
          "See references/catalogo.md in the tucatalogo-api skill.",
      );
    }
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
  const { displayMode, businessDescription } = page.data;
  return {
    data: { displayMode, businessDescription: businessDescription || "", segments: segments.map(toStored) },
    names,
  };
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

function previewCatalog(items, markdownTable) {
  const parts = [];
  let { displayMode, businessDescription, segments } = items[0].before;
  for (const { body, names } of items) {
    if (body.displayMode) {
      const from = displayMode;
      displayMode = body.displayMode;
      parts.push(
        from === displayMode
          ? `**Modo:** ya está en ${modeLabel(from)}`
          : `**Modo:** de ${modeLabel(from)} a ${modeLabel(displayMode)}`,
      );
      if (!LINKS_ONLY_MODES.includes(from) && LINKS_ONLY_MODES.includes(displayMode)) {
        parts.push(
          `⚠️ **Se quitan los bloques que tiene hoy la página (${segments.length})**: ` +
            "este modo deja uno solo, con los enlaces del negocio.",
        );
        segments = [];
      }
    }
    if ("businessDescription" in body) {
      const text = body.businessDescription.trim();
      parts.push(
        text === businessDescription
          ? "**Descripción:** ya está así"
          : `**Descripción del negocio**\n\n${markdownTable(
              ["Antes", "Después"],
              [[oneLine(businessDescription) || "(vacío)", oneLine(text) || "(vacío)"]],
            )}`,
      );
      businessDescription = text;
    }
    if (body.segments) {
      parts.push(previewBlocks(segments, body.segments, names, markdownTable));
      segments = body.segments;
    }
  }
  if (items.some(({ body }) => body.displayMode || body.segments)) {
    parts.push("Para volver a como estaba: portal, **Mi catálogo → Editor de catálogo → Historial de versiones**.");
  }
  if (items.some(({ body }) => "businessDescription" in body)) {
    parts.push("La descripción no queda en el historial de versiones: para devolverla hay que escribir otra vez la de antes.");
  }
  return parts.join("\n\n");
}

module.exports = { addProductNames, checkCatalogChange, previewCatalog, readCatalog, readCatalogUrl, toStored };
