import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { app } from "../app.ts";
import { prisma } from "../db/prisma.ts";

// An agent keeps the session cookie between requests, like a browser.
let agent = request.agent(app);

beforeEach(async () => {
  // Sessions and media items are deleted together with their user.
  await prisma.user.deleteMany();

  agent = request.agent(app);
  await agent
    .post("/auth/register")
    .send({ email: "user@example.com", password: "password123" });
});

describe("POST /media", () => {
  it("creates an item with the planned status by default", async () => {
    const res = await agent
      .post("/media")
      .send({ title: "Dune", type: "book" });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      title: "Dune",
      type: "book",
      status: "planned",
      rating: null,
      completedAt: null,
    });
  });

  it("sets the completion date when creating a completed item", async () => {
    await agent
      .post("/media")
      .send({ title: "Dune", type: "book", status: "completed", rating: 5 });

    const item = await prisma.mediaItem.findFirstOrThrow();
    expect(item.completedAt).toBeInstanceOf(Date);
  });

  it("rejects an item without a title", async () => {
    const res = await agent.post("/media").send({ type: "book" });

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.title");
  });
});

describe("GET /media/:id", () => {
  it("returns an item by id", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.get(`/media/${item.id}`);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: item.id, title: "Dune" });
  });

  it("returns 404 for an item that does not exist", async () => {
    const res = await agent.get("/media/999999");

    expect(res.status).toBe(404);
  });
});

describe("PATCH /media/:id", () => {
  it("updates the title of an item", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent
      .patch(`/media/${item.id}`)
      .send({ title: "Dune Messiah" });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ title: "Dune Messiah", type: "book" });
  });

  it("rejects an empty update", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.patch(`/media/${item.id}`).send({});

    expect(res.status).toBe(400);
  });
});

describe("DELETE /media/:id", () => {
  it("deletes an item", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.delete(`/media/${item.id}`);

    expect(res.status).toBe(204);
    expect(await prisma.mediaItem.count()).toBe(0);
  });
});

describe("GET /media", () => {
  it("returns 401 without a session", async () => {
    const res = await request(app).get("/media");

    expect(res.status).toBe(401);
  });

  it("lists the newest items first by default", async () => {
    await agent.post("/media").send({ title: "First", type: "book" });
    await agent.post("/media").send({ title: "Second", type: "book" });
    await agent.post("/media").send({ title: "Third", type: "book" });

    const res = await agent.get("/media");

    expect(res.body).toMatchObject({
      items: [{ title: "Third" }, { title: "Second" }, { title: "First" }],
    });
  });

  it("filters items by status", async () => {
    await agent
      .post("/media")
      .send({ title: "Dune", type: "book", status: "completed" });
    await agent
      .post("/media")
      .send({ title: "Hades", type: "game", status: "planned" });

    const res = await agent.get("/media?status=completed");

    expect(res.body).toMatchObject({
      items: [{ title: "Dune" }],
      totalItems: 1,
    });
  });

  it("returns the requested page with the totals", async () => {
    await agent.post("/media").send({ title: "First", type: "book" });
    await agent.post("/media").send({ title: "Second", type: "book" });
    await agent.post("/media").send({ title: "Third", type: "book" });

    const res = await agent.get("/media?page=2&perPage=2");

    expect(res.body).toMatchObject({
      items: [{ title: "First" }],
      page: 2,
      perPage: 2,
      totalItems: 3,
      totalPages: 2,
    });
  });

  it("rejects an invalid page number", async () => {
    const res = await agent.get("/media?page=0");

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.page");
  });
});

describe("GET /media ordered by rating", () => {
  const titlesOf = (res: request.Response): string[] =>
    (res.body as { items: { title: string }[] }).items.map(
      (item) => item.title,
    );

  beforeEach(async () => {
    const items = [
      { title: "Dune", type: "book", status: "completed", rating: 5 },
      { title: "Alien", type: "movie", status: "completed", rating: 3 },
      { title: "Heat", type: "movie", status: "completed", rating: 5 },
      { title: "Tetris", type: "game", status: "completed", rating: 1 },
      { title: "Hades", type: "game", status: "planned" },
      { title: "Severance", type: "series", status: "in_progress" },
      { title: "Arrival", type: "movie", status: "completed" },
    ];
    for (const item of items) {
      await agent.post("/media").send(item);
    }
  });

  const highestFirst = [
    "Heat",
    "Dune",
    "Alien",
    "Tetris",
    "Arrival",
    "Severance",
    "Hades",
  ];
  const lowestFirst = [
    "Tetris",
    "Alien",
    "Heat",
    "Dune",
    "Arrival",
    "Severance",
    "Hades",
  ];

  it("orders by rating from the highest when order is not sent", async () => {
    const res = await agent.get("/media?sort=rating");

    expect(res.status).toBe(200);
    expect(titlesOf(res)).toEqual(highestFirst);
  });

  it("orders from the highest rating with order=desc", async () => {
    const res = await agent.get("/media?sort=rating&order=desc");

    expect(titlesOf(res)).toEqual(highestFirst);
  });

  it("orders from the lowest rating with order=asc", async () => {
    const res = await agent.get("/media?sort=rating&order=asc");

    expect(titlesOf(res)).toEqual(lowestFirst);
  });

  it("keeps the newest first order without sort and ignores order", async () => {
    const plain = await agent.get("/media");
    const withOrder = await agent.get("/media?order=asc");

    expect(titlesOf(plain)[0]).toBe("Arrival");
    expect(titlesOf(withOrder)).toEqual(titlesOf(plain));
  });

  it("filters by status in the requested order", async () => {
    const res = await agent.get("/media?sort=rating&status=completed");

    expect(titlesOf(res)).toEqual([
      "Heat",
      "Dune",
      "Alien",
      "Tetris",
      "Arrival",
    ]);
  });

  it("shows every item once across pages, with the same totals", async () => {
    const pages = await Promise.all(
      [1, 2, 3].map((page) =>
        agent.get(`/media?sort=rating&order=asc&perPage=3&page=${page}`),
      ),
    );
    const unordered = await agent.get("/media?perPage=3");

    expect(pages.flatMap(titlesOf)).toEqual(lowestFirst);
    for (const res of pages) {
      expect(res.body).toMatchObject({
        totalItems: 7,
        totalPages: 3,
      });
    }
    expect(unordered.body).toMatchObject({ totalItems: 7, totalPages: 3 });
  });

  it("does not show another user's items", async () => {
    const other = request.agent(app);
    await other
      .post("/auth/register")
      .send({ email: "other@example.com", password: "password123" });
    await other
      .post("/media")
      .send({ title: "Secret", type: "book", status: "completed", rating: 5 });

    const res = await agent.get("/media?sort=rating");

    expect(titlesOf(res)).toEqual(highestFirst);
  });

  it("rejects an unknown sort value", async () => {
    const res = await agent.get("/media?sort=title");

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.sort");
  });

  it("rejects an unknown order value", async () => {
    const res = await agent.get("/media?sort=rating&order=up");

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.order");
  });

  it("keeps the newest first order when no item has a rating", async () => {
    await prisma.mediaItem.deleteMany();
    for (const title of ["First", "Second", "Third"]) {
      await agent.post("/media").send({ title, type: "book" });
    }

    const asc = await agent.get("/media?sort=rating&order=asc");
    const desc = await agent.get("/media?sort=rating&order=desc");

    expect(titlesOf(asc)).toEqual(["Third", "Second", "First"]);
    expect(titlesOf(desc)).toEqual(["Third", "Second", "First"]);
  });

  it("returns an empty page past the last one", async () => {
    const res = await agent.get("/media?sort=rating&page=9");

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ items: [], page: 9, totalItems: 7 });
  });

  it("moves an item to its new place after the rating changes", async () => {
    const before = await agent.get("/media?sort=rating");
    const alien = (
      before.body as { items: { id: number; title: string }[] }
    ).items.find((item) => item.title === "Alien");

    await agent.patch(`/media/${alien?.id}`).send({ rating: 5 });
    const after = await agent.get("/media?sort=rating");

    expect(titlesOf(after)).toEqual([
      "Heat",
      "Alien",
      "Dune",
      "Tetris",
      "Arrival",
      "Severance",
      "Hades",
    ]);
  });
});

describe("GET /media filtered by type", () => {
  const titlesOf = (res: request.Response): string[] =>
    (res.body as { items: { title: string }[] }).items.map(
      (item) => item.title,
    );

  beforeEach(async () => {
    const items = [
      { title: "Dune", type: "book", status: "completed", rating: 3 },
      { title: "Emma", type: "book", status: "planned" },
      { title: "Alien", type: "movie", status: "completed", rating: 3 },
      { title: "Heat", type: "movie", status: "completed", rating: 5 },
      { title: "Hades", type: "game", status: "planned" },
      { title: "Tetris", type: "game", status: "completed", rating: 5 },
      { title: "Hail Mary", type: "book", status: "completed", rating: 5 },
    ];
    for (const item of items) {
      await agent.post("/media").send(item);
    }
  });

  it("returns only items of the requested type, newest first", async () => {
    const res = await agent.get("/media?type=book");

    expect(res.status).toBe(200);
    expect(titlesOf(res)).toEqual(["Hail Mary", "Emma", "Dune"]);
  });

  it("returns all items when type is not sent", async () => {
    const res = await agent.get("/media");

    expect(res.body).toMatchObject({ totalItems: 7 });
  });

  it("returns only items that match both type and status", async () => {
    const res = await agent.get("/media?type=book&status=completed");

    expect(titlesOf(res)).toEqual(["Hail Mary", "Dune"]);
  });

  it("keeps the rating order inside the type", async () => {
    const desc = await agent.get("/media?type=book&sort=rating");
    const asc = await agent.get("/media?type=book&sort=rating&order=asc");

    expect(titlesOf(desc)).toEqual(["Hail Mary", "Dune", "Emma"]);
    expect(titlesOf(asc)).toEqual(["Dune", "Hail Mary", "Emma"]);
  });

  it("counts only matching items in pages and totals", async () => {
    const pages = await Promise.all(
      [1, 2].map((page) =>
        agent.get(`/media?type=book&perPage=2&page=${page}`),
      ),
    );

    expect(pages.flatMap(titlesOf)).toEqual(["Hail Mary", "Emma", "Dune"]);
    for (const res of pages) {
      expect(res.body).toMatchObject({ totalItems: 3, totalPages: 2 });
    }
  });

  it("returns an empty page past the last one", async () => {
    const res = await agent.get("/media?type=book&page=9");

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ items: [], page: 9, totalItems: 3 });
  });

  it("returns an empty list with zero totals when no item matches", async () => {
    const res = await agent.get("/media?type=series");

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      items: [],
      totalItems: 0,
      totalPages: 0,
    });
  });

  it("does not show another user's items", async () => {
    const other = request.agent(app);
    await other
      .post("/auth/register")
      .send({ email: "other@example.com", password: "password123" });
    await other.post("/media").send({ title: "Secret", type: "book" });

    const res = await agent.get("/media?type=book");

    expect(titlesOf(res)).toEqual(["Hail Mary", "Emma", "Dune"]);
  });

  it("shows an item under its new type after the type is edited", async () => {
    const emma = await prisma.mediaItem.findFirstOrThrow({
      where: { title: "Emma" },
    });

    await agent.patch(`/media/${emma.id}`).send({ type: "movie" });
    const books = await agent.get("/media?type=book");
    const movies = await agent.get("/media?type=movie");

    expect(titlesOf(books)).toEqual(["Hail Mary", "Dune"]);
    expect(titlesOf(movies)).toEqual(["Heat", "Alien", "Emma"]);
  });

  it("no longer shows a deleted item", async () => {
    const emma = await prisma.mediaItem.findFirstOrThrow({
      where: { title: "Emma" },
    });

    await agent.delete(`/media/${emma.id}`);
    const res = await agent.get("/media?type=book");

    expect(titlesOf(res)).toEqual(["Hail Mary", "Dune"]);
  });

  it.each([
    ["an unknown value", "type=music"],
    ["an empty value", "type="],
    ["a value in another letter case", "type=Book"],
    ["a repeated parameter", "type=book&type=movie"],
  ])("rejects %s", async (_name, query) => {
    const res = await agent.get(`/media?${query}`);

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.type");
  });
});

describe("another user's items", () => {
  beforeEach(async () => {
    const otherAgent = request.agent(app);
    await otherAgent
      .post("/auth/register")
      .send({ email: "other@example.com", password: "password123" });
    await otherAgent.post("/media").send({ title: "Hades", type: "game" });
  });

  it("returns 404 when reading another user's item", async () => {
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.get(`/media/${item.id}`);

    expect(res.status).toBe(404);
  });

  it("returns 404 and changes nothing when updating another user's item", async () => {
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.patch(`/media/${item.id}`).send({ title: "Mine" });

    expect(res.status).toBe(404);
    expect(await prisma.mediaItem.findFirstOrThrow()).toEqual(item);
  });

  it("returns 404 and keeps the item when deleting another user's item", async () => {
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.delete(`/media/${item.id}`);

    expect(res.status).toBe(404);
    expect(await prisma.mediaItem.count()).toBe(1);
  });

  it("lists only the user's own items", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });

    const res = await agent.get("/media");

    expect(res.body).toMatchObject({
      items: [{ title: "Dune" }],
      totalItems: 1,
    });
  });
});
