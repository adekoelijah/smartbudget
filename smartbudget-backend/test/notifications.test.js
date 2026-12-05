import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { createUser, startTestServer } from "./support/server.js";
import Notification from "../src/models/Notification.js";

let app;
before(async () => {
  app = await startTestServer();
});
after(() => app.stop());

const seed = (user, count, extra = {}) =>
  Notification.insertMany(
    Array.from({ length: count }, (_, index) => ({
      user: user._id,
      type: "transaction",
      title: "Expense Recorded",
      message: `Entry ${index}`,
      ...extra,
    }))
  );
const get = (token, query = "") => app.request("GET", `/api/notifications${query}`, { token });

test("the unread count covers every notification, not only the page returned", async () => {
  const { user, token } = await createUser();
  await seed(user, 25);

  const first = await get(token);
  assert.equal(first.data.notifications.length, 20);
  assert.equal(first.data.unreadCount, 25);
  assert.deepEqual(first.data.pagination, { page: 1, limit: 20, total: 25, pages: 2 });
  assert.equal((await get(token, "?page=2")).data.notifications.length, 5);
});

test("search and the unread filter apply to the user's own records only", async () => {
  const alice = await createUser();
  const bob = await createUser();
  await seed(alice.user, 1, { message: "Paid (a+b) rent" });
  await seed(alice.user, 1, { message: "Salary", isRead: true });
  await seed(bob.user, 1, { message: "Paid (a+b) rent" });

  const found = await get(alice.token, `?q=${encodeURIComponent("(a+b)")}`);
  assert.equal(found.data.pagination.total, 1);
  assert.equal((await get(alice.token, "?q=.*")).data.pagination.total, 0);
  assert.equal((await get(alice.token, "?isRead=false")).data.pagination.total, 1);
});

test("unusable filters are a 400, not a server error", async () => {
  const { token } = await createUser();
  for (const query of ["?page=abc", "?page=0", "?limit=-1", "?isRead=yes", "?type=nope", "?type[$ne]=x", "?q=a&q=b", `?q=${"x".repeat(101)}`]) {
    const res = await get(token, query);
    assert.equal(res.status, 400, `${query} -> ${res.status}`);
    assert.equal(res.data.code, "INVALID_QUERY");
  }
});

test("a malformed or foreign id is not found", async () => {
  const alice = await createUser();
  const bob = await createUser();
  const [theirs] = await seed(bob.user, 1);

  for (const id of ["nonsense", String(theirs._id)]) {
    for (const [method, path] of [["PATCH", `${id}/read`], ["DELETE", id]]) {
      const res = await app.request(method, `/api/notifications/${path}`, { token: alice.token });
      assert.equal(res.status, 404, `${method} ${path} -> ${res.status}`);
      assert.equal(res.data.code, "NOTIFICATION_NOT_FOUND");
    }
  }
  assert.equal((await Notification.findById(theirs._id)).isRead, false);
});

test("marking read keeps the first read time, and clearing leaves other users alone", async () => {
  const alice = await createUser();
  const bob = await createUser();
  const [mine] = await seed(alice.user, 2);
  await seed(bob.user, 1);
  const read = () => app.request("PATCH", `/api/notifications/${mine._id}/read`, { token: alice.token });

  const first = (await read()).data.notification.readAt;
  assert.equal((await read()).data.notification.readAt, first);

  await app.request("PATCH", "/api/notifications/read-all", { token: alice.token });
  assert.equal((await get(alice.token)).data.unreadCount, 0);
  await app.request("DELETE", "/api/notifications", { token: alice.token });
  assert.equal(await Notification.countDocuments({ user: bob.user._id }), 1);
});
