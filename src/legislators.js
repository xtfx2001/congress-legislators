const BASE = "https://raw.githubusercontent.com/unitedstates/congress-legislators/main";

/**
 * @typedef {Object} NormalizedLegislator
 * @property {string} id - Stable identifier (bioguide when available).
 * @property {string} firstName
 * @property {string} lastName
 * @property {string} fullName
 * @property {string} state - Two-letter state code.
 * @property {"house"|"senate"} chamber
 * @property {string} party
 * @property {string|undefined} district - Present for House members.
 * @property {any} raw - Original legislator record.
 */

async function loadYamlParser() {
  if (typeof jsyaml !== "undefined" && typeof jsyaml.load === "function") {
    return jsyaml;
  }

  const remoteModuleUrl = "https://cdn.jsdelivr.net/npm/js-yaml@4/dist/js-yaml.mjs";

  try {
    const mod = await import("js-yaml");
    return mod;
  } catch (pkgErr) {
    // Continue to remote fallback below.
  }

  try {
    const response = await fetch(remoteModuleUrl);
    if (!response.ok) {
      throw new Error(`Failed to download js-yaml: ${response.status}`);
    }
    const source = await response.text();
    const encoded =
      typeof Buffer !== "undefined"
        ? Buffer.from(source, "utf-8").toString("base64")
        : btoa(source);
    const mod = await import(`data:text/javascript;base64,${encoded}`);
    return mod;
  } catch (cdnErr) {
    throw new Error("Unable to load js-yaml for parsing YAML data.");
  }
}

function normalizeLegislator(raw) {
  const name = raw?.name || {};
  const terms = Array.isArray(raw?.terms) ? raw.terms : [];
  const latestTerm = terms[terms.length - 1] || {};

  const fullName =
    name.official_full ||
    [name.first, name.middle, name.last, name.suffix]
      .filter(Boolean)
      .join(" ")
      .replace(/\s+/g, " ")
      .trim();

  const chamber = latestTerm.type === "sen" ? "senate" : "house";
  const district = latestTerm.type === "rep" && latestTerm.district !== undefined
    ? String(latestTerm.district)
    : undefined;

  const id =
    (raw?.id?.bioguide || "") ||
    (raw?.id?.lis || "") ||
    (raw?.id?.govtrack !== undefined ? String(raw.id.govtrack) : "") ||
    (Array.isArray(raw?.id?.fec) && raw.id.fec.length ? raw.id.fec[0] : "");

  return {
    id,
    firstName: name.first || "",
    lastName: name.last || "",
    fullName: fullName || `${name.first || ""} ${name.last || ""}`.trim(),
    state: latestTerm.state || "",
    chamber,
    party: latestTerm.party || "",
    district,
    raw,
  };
}

/**
 * Load and normalize currently serving legislators.
 * @returns {Promise<NormalizedLegislator[]>}
 */
export async function loadLegislators() {
  const parser = await loadYamlParser();
  const url = `${BASE}/legislators-current.yaml`;

  let text;
  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Request failed with status ${response.status}`);
    }
    text = await response.text();
  } catch (err) {
    throw new Error(`Failed to fetch legislators data: ${err.message || err}`);
  }

  let records;
  try {
    records = parser.load(text);
  } catch (err) {
    throw new Error(`Failed to parse legislators YAML: ${err.message || err}`);
  }

  if (!Array.isArray(records)) {
    throw new Error("Unexpected legislators payload format.");
  }

  return records.map(normalizeLegislator);
}

/**
 * Case-insensitive substring search on fullName.
 * @param {NormalizedLegislator[]} legislators
 * @param {string} query
 * @returns {NormalizedLegislator[]}
 */
export function searchByName(legislators, query) {
  const trimmed = (query || "").trim().toLowerCase();
  if (!trimmed) return legislators;
  return legislators.filter((person) => person.fullName.toLowerCase().includes(trimmed));
}

/**
 * Filter by two-letter state code.
 * @param {NormalizedLegislator[]} legislators
 * @param {string} stateCode
 * @returns {NormalizedLegislator[]}
 */
export function filterByState(legislators, stateCode) {
  const code = (stateCode || "").trim().toUpperCase();
  if (!code) return legislators;
  return legislators.filter((person) => person.state.toUpperCase() === code);
}

/**
 * Filter by chamber ("house" | "senate").
 * @param {NormalizedLegislator[]} legislators
 * @param {"house"|"senate"|""} chamber
 * @returns {NormalizedLegislator[]}
 */
export function filterByChamber(legislators, chamber) {
  const value = (chamber || "").toLowerCase();
  if (!value) return legislators;
  return legislators.filter((person) => person.chamber === value);
}

/**
 * Filter by party label (e.g., "Democrat").
 * @param {NormalizedLegislator[]} legislators
 * @param {string} party
 * @returns {NormalizedLegislator[]}
 */
export function filterByParty(legislators, party) {
  const value = (party || "").trim().toLowerCase();
  if (!value) return legislators;
  return legislators.filter((person) => person.party.toLowerCase() === value);
}

export { BASE };
