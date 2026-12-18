import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import express from "express";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { app } from "../app.ts";
import { createDocsRouter } from "./docs.router.ts";

describe("documentation", () => {
  it("serves the page without a session", async () => {
    const res = await request(app).get("/docs");

    expect(res.status).toBe(200);
    expect(res.type).toBe("text/html");
    expect(res.text).toContain("deletion is permanent");
  });

  it("names the demo user and its password on the page", async () => {
    const res = await request(app).get("/docs");

    expect(res.text).toContain("demo@example.com");
    expect(res.text).toContain("password123");
  });

  it("serves the description file without a session", async () => {
    const res = await request(app).get("/docs/openapi.yaml");

    expect(res.status).toBe(200);
    expect(res.type).toBe("application/yaml");
  });

  it.each(["/docs/swagger-ui.css", "/docs/swagger-ui-bundle.js"])(
    "serves %s",
    async (path) => {
      const res = await request(app).get(path);

      expect(res.status).toBe(200);
    },
  );
});

// A deployment can sit under a folder such as `~/.apps`.
describe("documentation files under a folder that starts with a dot", () => {
  const files = ["openapi.yaml", "swagger-ui.css", "swagger-ui-bundle.js"];
  let root: string;
  let server: express.Express;

  beforeAll(() => {
    root = mkdtempSync(path.join(tmpdir(), "mediateka-docs-"));
    const dir = path.join(root, ".apps");
    mkdirSync(dir);
    for (const file of files) {
      writeFileSync(path.join(dir, file), "content");
    }
    server = express().use("/docs", createDocsRouter(dir, dir));
  });

  afterAll(() => {
    rmSync(root, { recursive: true, force: true });
  });

  it.each(files)("serves %s", async (file) => {
    const res = await request(server).get(`/docs/${file}`);

    expect(res.status).toBe(200);
  });
});
