import path from "node:path";
import { fileURLToPath } from "node:url";
import { Router } from "express";

const apiDocsDir = fileURLToPath(new URL("../../docs", import.meta.url));
const swaggerUiPackageDir = path.dirname(
  fileURLToPath(import.meta.resolve("swagger-ui-dist/package.json")),
);

// `validatorUrl: null` keeps the description from being sent to the online
// validator of Swagger.
const page = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>mediateka-api documentation</title>
    <link rel="stylesheet" href="/docs/swagger-ui.css">
  </head>
  <body>
    <p role="note" style="margin: 0; padding: 12px 20px; background: #fff4ce; font-family: sans-serif">
      Requests sent from this page are real: they change stored data, and deletion is permanent.
    </p>
    <p style="margin: 0; padding: 12px 20px; background: #e8f1fb; font-family: sans-serif">
      Demo user: <code>demo@example.com</code>, password <code>password123</code>.
      Send them with <code>POST /auth/login</code> to try the other requests.
    </p>
    <div id="swagger-ui"></div>
    <script src="/docs/swagger-ui-bundle.js"></script>
    <script>
      SwaggerUIBundle({
        url: "/docs/openapi.yaml",
        dom_id: "#swagger-ui",
        validatorUrl: null,
      });
    </script>
  </body>
</html>
`;

export function createDocsRouter(
  descriptionDir: string,
  swaggerUiDir: string,
): Router {
  const router = Router();

  router.get("/", (_req, res) => {
    res.type("html").send(page);
  });

  router.get("/openapi.yaml", (_req, res) => {
    // With `root`, a folder above the file may start with a dot, as in `~/.apps`.
    res
      .type("application/yaml")
      .sendFile("openapi.yaml", { root: descriptionDir });
  });

  // Only the two files that the page needs, not the whole package.
  for (const file of ["swagger-ui.css", "swagger-ui-bundle.js"]) {
    router.get(`/${file}`, (_req, res) => {
      res.sendFile(file, { root: swaggerUiDir });
    });
  }

  return router;
}

export const docsRouter = createDocsRouter(apiDocsDir, swaggerUiPackageDir);
