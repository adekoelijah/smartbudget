import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { createUser, startTestServer } from "./support/server.js";

let app;
let token;
before(async () => {
  app = await startTestServer();
  ({ token } = await createUser());
  const add = (body) =>
    app.request("POST", "/api/transactions", {
      token,
      body: { category: "Food", type: "expense", ...body },
    });
  await add({ title: '=HYPERLINK("x"), "quoted"', amount: 0.1, date: "2026-03-31T18:00:00Z", note: "kept" });
  await add({ title: "Lunch", amount: 0.2, date: "2026-03-01" });
});
after(() => app.stop());

const get = (path) => app.request("GET", `/api/export/${path}`, { token });

test("M-13: notes are stored", async () => {
  const list = await app.request("GET", "/api/transactions", { token });
  assert.ok(list.data.some((t) => t.note === "kept"));
});

test("M-15: CSV is quoted and formulas are neutralised", async () => {
  const res = await get("csv-stream");
  assert.equal(res.status, 200);
  assert.ok(res.data.includes(`"'=HYPERLINK(""x""), ""quoted""","expense","Food",0.1,"2026-03-31","kept"`), res.data);
});

test("M-16: the end date includes the whole day, and bad dates are rejected", async () => {
  const res = await get("csv-stream?startDate=2026-03-01&endDate=2026-03-31");
  assert.equal(res.data.trim().split("\n").length, 3);
  assert.equal((await get("csv-stream?startDate=nonsense")).status, 400);
  assert.equal((await get("pdf?endDate=nonsense")).status, 400);
});

test("XLSX and PDF exports succeed", async () => {
  assert.equal((await get("xlsx")).status, 200);
  assert.equal((await get("pdf")).status, 200);
});
