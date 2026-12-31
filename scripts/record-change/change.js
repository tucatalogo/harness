// What is being changed, and how the data before and after compare.

const IGNORED_FIELDS = new Set(["updatedAt"]);
const ENTITIES = {
  products: "product",
  lines: "line",
  collections: "collection",
  blogs: "blog",
  orders: "order",
  brands: "brand",
  references: "reference",
  catalog: "catalog",
};

function fail(message) {
  console.error(message);
  process.exit(1);
}

const isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const oneLine = (text) => String(text).replace(/\s+/g, " ").trim();
const normalize = (text) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

// Works out the entity and the action from the request.
function describeTarget({ method, url, body }) {
  const [collection, id, ...rest] = url.split("?")[0].replace(/^\/api\//, "").split("/").filter(Boolean);
  if (!collection) fail("PATH does not name an entity.");
  const target = { collection, entity: ENTITIES[collection] || collection, id: id || "", label: id || "" };
  if (collection === "settings" && id === "branding") {
    // The description of the business is part of the catalog page.
    Object.assign(target, { collection: "catalog", entity: "catalog", id: "catalog", label: "description" });
  } else if (collection === "catalog") {
    // There is only one page per tenant: the label is the part that changes.
    target.id = "catalog";
  } else if (id === "massive") {
    target.id = "";
    target.label = ["massive", ...rest].join("-");
  } else if (id === "assign") {
    target.id = body && body.id ? String(body.id) : "";
    target.label = target.id || "assign";
  }
  if (method === "DELETE") target.action = "deleted";
  else if (method === "POST" && !id) target.action = "created";
  else target.action = "updated";
  return target;
}

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const UNKNOWN = Symbol("unknown");

// Fields that are sent with one name and read with another.
const READ_AS = { collectionsSlugs: "collections", brandsSlugs: "brands" };

function requestedRows(before, body) {
  return Object.entries(isObject(body) ? body : {}).map(([sentField, value]) => {
    const field = READ_AS[sentField] || sentField;
    return [field, before && field in before ? before[field] : UNKNOWN, value];
  });
}

function changedRows(before, after, body) {
  if (!before || !after) return requestedRows(before, body);
  const rows = [];
  for (const field of new Set([...Object.keys(before), ...Object.keys(after)])) {
    if (!IGNORED_FIELDS.has(field) && !same(before[field], after[field])) {
      rows.push([field, before[field], after[field]]);
    }
  }
  // Sent fields that the API does not return when reading.
  for (const [field, , value] of requestedRows(before, body)) {
    if (!(field in before) && !(field in after)) rows.push([field, UNKNOWN, value]);
  }
  return rows;
}

module.exports = {
  UNKNOWN,
  changedRows,
  describeTarget,
  fail,
  isObject,
  normalize,
  oneLine,
  requestedRows,
  same,
};
