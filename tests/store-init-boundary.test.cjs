const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { transform } = require("next/dist/build/swc");

const filename = "app/(core)/utils/fetchStoreInit.js";
const source = fs.readFileSync(path.resolve(__dirname, "..", filename), "utf8");
const payload = { rd: [{ ApiUrl: "https://example.test/api", version: "1" }], rd1: [], rd2: [{}] };

async function loader({ host = "procatalog.web", read = () => ({ Data: payload }) } = {}) {
  const calls = [];
  const database = {};
  const modules = {
    "@/db/tenantManager.js": { getTenantDb: (value) => { calls.push(value); return database; } },
    "@/db/procedures/getStoreInit.js": { getStoreInit: (db, options) => { assert.equal(db, database); assert.equal(options.domain, calls.at(-1)); return read(); } },
    "./getDomainInfo.js": { getDomainInfo: async () => ({ hostname: host }) },
  };
  const { code } = await transform(source, { filename, jsc: { parser: { syntax: "ecmascript" }, target: "es2020" }, module: { type: "commonjs" } });
  const module = { exports: {} };
  vm.runInNewContext(code, { module, exports: module.exports, console: { error() {} }, require: (id) => {
    assert.ok(Object.hasOwn(modules, id), `Unexpected loader dependency: ${id}`);
    return modules[id];
  } });
  return { fetch: module.exports.fetchStoreInitData, calls };
}

test("StoreInit has an explicit server boundary and no SQLite action barrel dependency", () => {
  assert.match(source, /^\s*["']use server["'];/);
  assert.doesNotMatch(source, /sqliteActions|\bwindow\b/);
});

test("the resolved request tenant and preserves both response shapes", async () => {
  const { fetch, calls } = await loader();
  const response = await fetch();
  assert.equal(response.Status, "200");
  assert.equal(response.Data, payload);
  assert.equal(response.rd, payload.rd);
  assert.equal(response.rd1, payload.rd1);
  assert.equal(response.rd2, payload.rd2);
  assert.deepEqual(calls, ["procatalog.web"]);
});

test("request host and explicit server tenant are respected", async () => {
  const { fetch, calls } = await loader({ host: "store.example:8012" });
  await fetch();
  await fetch("other.example");
  assert.deepEqual(calls, ["store.example", "other.example"]);
});

test("missing domain never opens a database", async () => {
  const { fetch, calls } = await loader({ host: "" });
  const result = await fetch();
  assert.equal(result.Status, "400");
  assert.equal(result.isMissing, true);
  assert.equal(calls.length, 0);
});

test("missing data and database failures preserve the error contract", async () => {
  const missing = await loader({ read: () => ({ Status: "404", Data: { rd: [] } }) });
  assert.equal((await missing.fetch()).isMissing, true);
  const failed = await loader({ read: () => { throw new Error("database unavailable"); } });
  const result = await failed.fetch();
  assert.equal(result.Status, "500");
  assert.equal(result.Message, "database unavailable");
});
