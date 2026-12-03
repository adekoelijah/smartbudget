import { beforeEach, describe, expect, it, vi } from "vitest";
import axios, { AxiosError } from "axios";

const store = new Map();
vi.stubGlobal("localStorage", {
  getItem: (key) => store.get(key) ?? null,
  setItem: (key, value) => store.set(key, value),
  removeItem: (key) => store.delete(key),
});
const events = [];
vi.stubGlobal("window", { dispatchEvent: (event) => events.push(event.type) });

let calls = [];
let respond;
const adapter = async (config) => {
  const path = config.url.replace(/^https?:\/\/[^/]+/, "").replace(/^\/api/, "");
  calls.push(path);
  const [status, data] = respond(path, config);
  const response = { status, data, config, headers: {}, statusText: String(status) };
  if (status >= 400) throw new AxiosError("request failed", "ERR", config, null, response);
  return response;
};
axios.defaults.adapter = adapter;
const { default: api } = await import("./api.js");
api.defaults.adapter = adapter;

beforeEach(() => {
  calls = [];
  events.length = 0;
  store.clear();
});

describe("CR-06: handling 401 responses", () => {
  it("a wrong password rejects with the server message and does not refresh", async () => {
    respond = () => [401, { message: "Invalid credentials" }];
    await expect(api.post("/auth/login", {})).rejects.toMatchObject({
      response: { data: { message: "Invalid credentials" } },
    });
    expect(calls).toEqual(["/auth/login"]);
  });

  it("an expired session rejects and announces logout", async () => {
    store.set("token", "old");
    respond = () => [401, {}];
    await expect(api.get("/transactions")).rejects.toBeTruthy();
    expect(calls).toEqual(["/transactions", "/auth/refresh-token"]);
    expect(store.has("token")).toBe(false);
    expect(events).toContain("auth:logout");
  });

  it("an expired access token is refreshed once and the request retried", async () => {
    store.set("token", "old");
    respond = (path, config) => {
      if (path === "/auth/refresh-token") return [200, { token: "new" }];
      return config.headers.Authorization === "Bearer new" ? [200, []] : [401, {}];
    };
    const [first, second] = await Promise.all([api.get("/transactions"), api.get("/budgets")]);
    expect([first.status, second.status]).toEqual([200, 200]);
    expect(calls.filter((c) => c === "/auth/refresh-token")).toHaveLength(1);
  });
});
