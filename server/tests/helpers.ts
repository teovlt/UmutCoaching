// Shared by the API's tests. They need a throwaway MongoDB (TEST_MONGODB_URI):
// each file uses its own "umut-tests-…" database, dropped before and after.
import type { AddressInfo } from "node:net";
import { after } from "node:test";
import express, { type Router } from "express";
import mongoose from "mongoose";
import { errorHandler, notFoundHandler } from "../src/middleware/error.middleware.js";
import { User } from "../src/models/User.js";
import { signToken } from "../src/utils/jwt.js";
import { hashPassword } from "../src/utils/password.js";
import type { Role } from "../src/utils/roles.js";

process.env.JWT_SECRET = "test-only";

export const testUri = (name: string) => {
  const uri = process.env.TEST_MONGODB_URI;
  if (!uri) throw new Error("Set TEST_MONGODB_URI to a throwaway MongoDB (README › Tests)");
  const url = new URL(uri);
  // Never the database named in the URI, in case it is a real one
  url.pathname = `/umut-tests-${name}`;
  return url.href;
};

/** Mongoose makes the collections and their indexes in the background: waits for them */
const indexed = () => Promise.all(Object.values(mongoose.models).map((model) => model.init()));

// Awaited by each file, not in before(): Node runs the before() hooks of a file
// at the same time, so an account could be created, then dropped with the database.
export const useDatabase = async (name: string) => {
  await mongoose.connect(testUri(name));
  await indexed();
  await mongoose.connection.dropDatabase();
  await indexed();
  after(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });
};

export const PASSWORD = "correct horse battery";

let made = 0;
export const createAccount = async (role: Role, username = `${role}${++made}`) => {
  const user = await User.create({ username, email: `${username}@example.test`, role, passwordHash: await hashPassword(PASSWORD) });
  return { user, id: user.id as string, token: signToken({ userId: user.id, version: 0 }) };
};

export interface Answer {
  status: number;
  // biome-ignore lint: whatever the route answers
  json: any;
  text: string;
  headers: Headers;
}

/** Serves `routes` on a free port. Each call comes from its own IP unless `ip` is given, so rate limits don't mix. */
export const useApi = async (routes: () => Record<string, Router>) => {
  let calls = 0;
  const app = express().set("trust proxy", 1).use(express.json());
  for (const [path, router] of Object.entries(routes())) app.use(path, router);
  app.use(notFoundHandler).use(errorHandler);
  const server = await new Promise<import("node:http").Server>((resolve) => {
    const listening = app.listen(0, "127.0.0.1", () => resolve(listening));
  });
  const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  after(() => {
    server.close();
    server.closeAllConnections();
  });

  return async (
    method: string,
    path: string,
    { body, token, ip, form, raw }: { body?: unknown; token?: string; ip?: string; form?: FormData; raw?: string } = {},
  ): Promise<Answer> => {
    calls++;
    const json = raw ?? (body === undefined ? undefined : JSON.stringify(body));
    const payload = form ?? json;
    const res = await fetch(url + path, {
      method,
      headers: {
        "X-Forwarded-For": ip ?? `10.0.${calls >> 8}.${calls & 255}`,
        ...(token === undefined ? {} : { Authorization: `Bearer ${token}` }),
        ...(json === undefined ? {} : { "Content-Type": "application/json" }),
      },
      ...(payload === undefined ? {} : { body: payload }),
    });
    const text = await res.text();
    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = undefined;
    }
    return { status: res.status, json: parsed, text, headers: res.headers };
  };
};

/** Waits until `check` is true (background work with no promise to wait for) */
export const until = async (check: () => unknown) => {
  for (let i = 0; i < 200; i++) {
    if (await check()) return;
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  throw new Error("Never happened");
};
