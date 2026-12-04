const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const root = path.join(__dirname, "..");
const dataRoot = path.join(root, "data");

function flatten(value, prefix = "") {
  return Object.entries(value).flatMap(([key, item]) => {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    return item && typeof item === "object" && !Array.isArray(item)
      ? flatten(item, fullKey)
      : [[fullKey, item]];
  });
}

test("every application locale has the same complete string-key schema", () => {
  const locales = fs
    .readdirSync(dataRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
  assert.ok(
    locales.includes("en-US") && locales.includes("pt-BR"),
    "English and Brazilian Portuguese catalogs are required",
  );
  const catalogs = locales.map((locale) => {
    const file = path.join(dataRoot, locale, "ui.json");
    assert.ok(fs.existsSync(file), `Missing catalog for ${locale}`);
    return [locale, JSON.parse(fs.readFileSync(file, "utf8"))];
  });
  const baseline = flatten(catalogs[0][1]);
  assert.ok(baseline.length > 0, "Catalog must not be empty");
  for (const [locale, catalog] of catalogs) {
    assert.deepEqual(
      flatten(catalog).map(([key]) => key),
      baseline.map(([key]) => key),
      `${locale} keys differ`,
    );
    for (const [key, value] of flatten(catalog))
      assert.equal(typeof value, "string", `${locale}.${key} must be a string`);
  }
});

test("explicit UI locale registry matches every application catalog directory", () => {
  const source = fs.readFileSync(
    path.join(root, "shared/ui-catalog.js"),
    "utf8",
  );
  const registry = [...source.matchAll(/code: '([a-z]{2}-[A-Z]{2})'/g)]
    .map((match) => match[1])
    .sort();
  const directories = fs
    .readdirSync(dataRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
  assert.deepEqual(registry, directories);
});

test("every locale catalog contains the language settings messages", () => {
  const locales = fs
    .readdirSync(dataRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name);
  for (const locale of locales) {
    const catalog = JSON.parse(
      fs.readFileSync(path.join(dataRoot, locale, "ui.json"), "utf8"),
    );
    for (const key of [
      "settings",
      "language",
      "settingsSaved",
      "settingsSaveFailed",
    ]) {
      assert.equal(
        typeof catalog.common?.[key],
        "string",
        `Missing ${locale}.common.${key}`,
      );
    }
  }
});

test("saved locale wins, unsupported saved locale falls back to Chrome locale, then English", async () => {
  const source = fs.readFileSync(
    path.join(root, "shared/ui-catalog.js"),
    "utf8",
  );
  async function resolveLocale(saved, chromeLocale) {
    const context = {
      chrome: {
        storage: { local: { get: async () => ({ viktorUiLocale: saved }) } },
        i18n: { getUILanguage: () => chromeLocale },
        runtime: { getURL: (value) => value },
      },
      fetch: async (url) => ({
        ok: true,
        json: async () =>
          JSON.parse(
            fs.readFileSync(
              path.join(
                dataRoot,
                url.match(/data\/(.*)\/ui\.json/)[1],
                "ui.json",
              ),
              "utf8",
            ),
          ),
      }),
      console: { warn() {} },
    };
    vm.runInNewContext(source, context);
    return (await context.ViktorUiCatalog.loadPreferredUiCatalog()).locale;
  }
  assert.equal(await resolveLocale("pt-BR", "en-US"), "pt-BR");
  assert.equal(await resolveLocale("fr-FR", "pt-BR"), "pt-BR");
  assert.equal(await resolveLocale(undefined, "fr-FR"), "en-US");
});

test("Chrome manifest locale catalog has required fields and the manifest points to its messages", () => {
  const manifest = JSON.parse(
    fs.readFileSync(path.join(root, "manifest.json"), "utf8"),
  );
  const chromeMessages = JSON.parse(
    fs.readFileSync(
      path.join(root, "_locales", manifest.default_locale, "messages.json"),
      "utf8",
    ),
  );
  assert.equal(manifest.default_locale, "en_US");
  for (const [field, key] of [
    ["name", "extensionName"],
    ["description", "extensionDescription"],
    ["action.default_title", "actionTitle"],
  ]) {
    const value = field
      .split(".")
      .reduce((node, part) => node?.[part], manifest);
    assert.equal(value, `__MSG_${key}__`);
    assert.equal(
      typeof chromeMessages[key]?.message,
      "string",
      `Missing Chrome message ${key}`,
    );
  }
});

test("application source references catalog keys that exist in every locale", () => {
  const locales = fs
    .readdirSync(dataRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name);
  const sourceFiles = ["content/floating.js", "background/service-worker.js"];
  const source = sourceFiles
    .map((file) => fs.readFileSync(path.join(root, file), "utf8"))
    .join("\n");
  const keys = [
    ...source.matchAll(
      /t\(\s*['"](panel|notices|errors|background)\.([A-Za-z][A-Za-z0-9]*)['"]/g,
    ),
  ].map((match) => `${match[1]}.${match[2]}`);
  assert.ok(keys.length > 0, "Application must reference catalog keys");
  for (const locale of locales) {
    const catalog = JSON.parse(
      fs.readFileSync(path.join(dataRoot, locale, "ui.json"), "utf8"),
    );
    for (const key of keys)
      assert.notEqual(
        key.split(".").reduce((node, part) => node?.[part], catalog),
        undefined,
        `${locale}.${key} missing`,
      );
  }
});

test("all locale catalogs use identical named placeholders for each key", () => {
  const locales = fs
    .readdirSync(dataRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name);
  const catalogs = locales.map((locale) =>
    JSON.parse(fs.readFileSync(path.join(dataRoot, locale, "ui.json"), "utf8")),
  );
  const placeholders = (value) =>
    [...value.matchAll(/\{([A-Za-z][A-Za-z0-9_]*)\}/g)]
      .map((match) => match[1])
      .sort();
  const baseline = flatten(catalogs[0]);
  for (const catalog of catalogs.slice(1)) {
    const entries = flatten(catalog);
    for (let i = 0; i < baseline.length; i++)
      assert.deepEqual(
        placeholders(entries[i][1]),
        placeholders(baseline[i][1]),
        `Placeholder mismatch: ${baseline[i][0]}`,
      );
  }
});

test("every locale directory has a Chrome messages file matching the manifest default locale", () => {
  const manifest = JSON.parse(
    fs.readFileSync(path.join(root, "manifest.json"), "utf8"),
  );
  const localeDirectories = fs
    .readdirSync(path.join(root, "_locales"), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name);
  assert.ok(localeDirectories.includes(manifest.default_locale));
  assert.ok(localeDirectories.includes("en_US"));
  for (const directory of localeDirectories) {
    const chromeCatalog = JSON.parse(
      fs.readFileSync(
        path.join(root, "_locales", directory, "messages.json"),
        "utf8",
      ),
    );
    for (const key of ["extensionName", "extensionDescription", "actionTitle"])
      assert.equal(
        typeof chromeCatalog[key]?.message,
        "string",
        `${directory}.${key} missing`,
      );
  }
});
