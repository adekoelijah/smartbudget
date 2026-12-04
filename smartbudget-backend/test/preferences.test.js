import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { createUser, startTestServer } from "./support/server.js";

let app;
before(async () => {
  app = await startTestServer();
});
after(() => app.stop());

const patch = (token, body) => app.request("PATCH", "/api/preferences", { token, body });

test("H-03: prototype keys cannot break preferences for other users", async () => {
  const attacker = await createUser();
  const victim = await createUser();

  // Sent as raw JSON text so "__proto__.save" arrives as an ordinary key.
  await patch(attacker.token, JSON.parse('{"__proto__.save":"x","constructor.prototype":"x"}'));

  const res = await patch(victim.token, { "privacy.analytics": false });
  assert.equal(res.status, 200);
  assert.equal(res.data.settings.privacy.analytics, false);
});

test("a known preference is saved; an invalid value returns 400", async () => {
  const { token } = await createUser();
  assert.equal((await patch(token, { "regional.currency": "USD" })).data.settings.regional.currency, "USD");
  assert.equal((await patch(token, { "privacy.profileVisibility": "nobody" })).status, 400);
});
