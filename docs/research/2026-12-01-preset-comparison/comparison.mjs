// Embedded in the standalone HTML and exercised by the matrix regression tests.
export function createRuleComparison(data) {
  const byId = new Map(data.rows.map(row => [row[0], row]));
  const extensions = new Set(Object.entries(data.extensions).filter(([base]) => byId.has(base)).map(([, id]) => id));
  const collator = new Intl.Collator("en-US", { numeric: true });
  const rows = [];
  for (const base of data.rows) {
    if (extensions.has(base[0])) continue;
    const extension = byId.get(data.extensions[base[0]]);
    const sources = extension ? [base, extension] : [base];
    const ids = sources.map(source => source[0]);
    rows.push({
      base, extension, ids,
      plugin: base[0].slice(0, base[0].lastIndexOf("/")),
      name: base[0].slice(base[0].lastIndexOf("/") + 1),
      searchText: sources.flatMap(([id, , , description]) =>
        [id, id.replace(/^typescript\//, "@typescript-eslint/"), description]).join(" ").toLowerCase(),
    });
  }

  function sortRows(rows, order) {
    return rows.toSorted((a, b) => {
      if (order === "name") {
        const byName = collator.compare(a.name, b.name);
        if (byName) return byName;
      }
      return collator.compare(a.plugin, b.plugin) || collator.compare(a.name, b.name);
    });
  }

  function value(source, file, column) {
    return data.values[source[2][file]?.[column] ?? source[1][column]];
  }

  function cell(row, file, column) {
    const baseId = row.base[0];
    const setting = value(row.base, file, column);
    const shared = data.sharedOwners[column]?.includes(baseId) ?? false;
    const sources = [{ id: baseId, setting, ts: shared, shared }];
    if (row.extension) {
      sources.push({ id: row.extension[0], setting: value(row.extension, file, column), ts: true });
    }
    const active = sources.filter(source => source.setting !== null && source.setting !== "off");
    const fallback = sources.some(source => source.setting === "off") ? "off" : null;
    return { sources, active, fallback };
  }

  // ESLint may enumerate option keys in a different order than Oxlint.
  function ordered(value) {
    if (Array.isArray(value)) return value.map(ordered);
    if (value && typeof value === "object") {
      return Object.fromEntries(Object.keys(value).sort().map(key => [key, ordered(value[key])]));
    }
    return value;
  }
  const keys = new Map(data.values.map(value => {
    const space = value?.indexOf(" ") ?? -1;
    return [value, space < 0 ? value : value.slice(0, space) + " " + JSON.stringify(ordered(JSON.parse(value.slice(space + 1))))];
  }));
  function comparisonKey({ active, fallback }) {
    if (!active.length) return fallback;
    return JSON.stringify(active.map(({ ts, setting }) => [ts, keys.get(setting)]));
  }
  function exportCell({ sources, active, fallback }) {
    if (!active.length) return fallback;
    if (sources.length === 1) return active[0].setting;
    return active.map(source => source.setting + " (" + source.id + (source.shared ? ", TS extension" : "") + ")").join(" + ");
  }
  return { rows, sortRows, cell, comparisonKey, exportCell };
}
