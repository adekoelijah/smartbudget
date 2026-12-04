import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { io as connect } from "socket.io-client";
import { createUser, startTestServer } from "./support/server.js";
import { getIO, initSocket } from "../src/socket/socket.js";

let app;
const clients = [];
before(async () => {
  app = await startTestServer({ onServer: (server) => initSocket(server) });
});
after(async () => {
  clients.forEach((c) => c.disconnect());
  await app.stop();
});

const open = (auth) =>
  new Promise((resolve) => {
    const client = connect(app.url, { auth, transports: ["websocket"], reconnection: false });
    clients.push(client);
    client.once("connect", () => resolve({ client, connected: true }));
    client.once("connect_error", (error) => resolve({ client, connected: false, error }));
  });

test("CR-03: sockets without a valid token are rejected", async () => {
  assert.equal((await open({})).connected, false);
  assert.equal((await open({ token: "garbage" })).connected, false);
});

test("CR-03: a client cannot subscribe to another user's events", async () => {
  const alice = await createUser();
  const bob = await createUser();
  const { client, connected } = await open({ token: alice.token });
  assert.equal(connected, true);

  const received = [];
  client.on("probe", (value) => received.push(value));
  client.emit("join", String(bob.user._id));
  client.emit("join:user", { userId: String(bob.user._id) });
  await new Promise((r) => setTimeout(r, 200));

  getIO().to(String(bob.user._id)).emit("probe", "bob");
  getIO().to(String(alice.user._id)).emit("probe", "alice");
  await new Promise((r) => setTimeout(r, 200));

  assert.deepEqual(received, ["alice"]);
});
