import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { app } from "../app.ts";

const DOCS_PREFIX = "/docs";
const HTTP_METHODS = ["get", "put", "post", "delete", "patch", "head"];

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  return (
    (typeof value === "object" || typeof value === "function") && value !== null
  );
}

// Reads the routes that Express has registered, nested routers included.
function routesOf(router: unknown, prefix: string): string[] {
  if (!isRecord(router) || !Array.isArray(router["stack"])) {
    return [];
  }
  return router["stack"].flatMap((layer: unknown) => {
    if (!isRecord(layer)) {
      return [];
    }
    const { route, handle, rawPath } = layer;
    if (isRecord(route) && isRecord(route["methods"])) {
      const path = `${prefix}${String(route["path"])}`
        .replace(/:(\w+)/g, "{$1}")
        .replace(/(.)\/$/, "$1");
      return Object.keys(route["methods"]).map(
        (method) => `${method.toUpperCase()} ${path}`,
      );
    }
    const mount = typeof rawPath === "string" && rawPath !== "/" ? rawPath : "";
    return routesOf(handle, `${prefix}${mount}`);
  });
}

function isDocsEndpoint(endpoint: string): boolean {
  const path = endpoint.slice(endpoint.indexOf(" ") + 1);
  return path === DOCS_PREFIX || path.startsWith(`${DOCS_PREFIX}/`);
}

function codeEndpoints(): string[] {
  const router: unknown = "router" in app ? app.router : undefined;
  return routesOf(router, "")
    .filter((endpoint) => !isDocsEndpoint(endpoint))
    .sort();
}

function describedEndpoints(): string[] {
  const file = new URL("../../docs/openapi.yaml", import.meta.url);
  const document: unknown = parse(readFileSync(file, "utf8"));
  if (!isRecord(document) || !isRecord(document["paths"])) {
    return [];
  }
  return Object.entries(document["paths"])
    .flatMap(([path, operations]) =>
      Object.keys(isRecord(operations) ? operations : {})
        .filter((key) => HTTP_METHODS.includes(key))
        .map((method) => `${method.toUpperCase()} ${path}`),
    )
    .sort();
}

describe("OpenAPI description", () => {
  it.each([
    ["GET /docs", true],
    ["GET /docs/openapi.yaml", true],
    ["GET /docs-export", false],
    ["GET /docsearch", false],
  ])("treats %s as a documentation route: %s", (endpoint, expected) => {
    expect(isDocsEndpoint(endpoint)).toBe(expected);
  });

  it("has the same endpoints as the code", () => {
    expect(describedEndpoints()).toEqual(codeEndpoints());
  });

  it("uses the demo user in the login example", () => {
    const file = new URL("../../docs/openapi.yaml", import.meta.url);

    expect(readFileSync(file, "utf8")).toMatch(
      /operationId: login[\s\S]*?example:\s+email: demo@example\.com\s+password: password123/,
    );
  });
});
