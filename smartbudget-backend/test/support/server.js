import "./env.js";
import crypto from "node:crypto";
import http from "node:http";
import mongoose from "mongoose";
import { MongoMemoryReplSet } from "mongodb-memory-server";

import app from "../../src/app.js";
import User from "../../src/models/User.js";
import Session from "../../src/models/Session.js";
import generateToken from "../../src/utils/generateToken.js";

export const PASSWORD = "Passw0rd!";

export const startTestServer = async ({ onServer } = {}) => {
  // A replica set is required because parts of the app use transactions.
  const mongo = await MongoMemoryReplSet.create({
    replSet: { count: 1 },
    // Starting mongod can be slow on a busy Windows machine.
    instanceOpts: [{ launchTimeout: 60_000 }],
  });
  mongoose.set("strictQuery", true); // mirrors src/config/db.js
  await mongoose.connect(mongo.getUri("smartbudget-test"));
  await Promise.all(Object.values(mongoose.models).map((model) => model.init()));

  const server = http.createServer(app);
  const extra = onServer ? await onServer(server) : undefined;
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const url = `http://127.0.0.1:${server.address().port}`;

  const request = async (method, path, { token, body, cookie } = {}) => {
    const response = await fetch(url + path, {
      method,
      redirect: "manual",
      headers: {
        ...(body ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(cookie ? { Cookie: cookie } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    const text = await response.text();
    let data = text;
    try {
      data = JSON.parse(text);
    } catch {
      // non-JSON response (CSV, empty body)
    }
    return { status: response.status, data, headers: response.headers };
  };

  const stop = async () => {
    extra?.close?.();
    server.closeAllConnections();
    await new Promise((resolve) => server.close(() => resolve()));
    await mongoose.disconnect();
    await mongo.stop();
  };

  return { url, server, request, stop, extra };
};

export const createUser = async (overrides = {}) => {
  const user = await User.create({
    firstName: "Test",
    lastName: "User",
    email: `user-${crypto.randomUUID()}@example.com`,
    password: PASSWORD,
    authProvider: "local",
    isEmailVerified: true,
    ...overrides,
  });
  const session = await Session.create({
    user: user._id,
    refreshTokenHash: crypto.randomUUID(),
    expiresAt: new Date(Date.now() + 60 * 60 * 1000),
  });
  return { user, session, token: generateToken(user._id, session._id) };
};
