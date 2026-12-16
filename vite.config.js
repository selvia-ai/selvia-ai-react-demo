import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import { handleSelvia } from "./server/selvia.js";

export default defineConfig(({ mode }) => {
  // Load SELVIA_* from .env into the Node process only (never into the browser bundle).
  Object.assign(process.env, loadEnv(mode, process.cwd(), "SELVIA_"));

  const selviaApi = {
    name: "selvia-api",
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        try {
          if (!(await handleSelvia(req, res))) next();
        } catch (err) {
          console.error(err);
          res.statusCode = 502;
          res.setHeader("Content-Type", "application/json");
          res.end(JSON.stringify({ error: "Could not reach the Selvia AI API." }));
        }
      });
    },
  };

  return { plugins: [react(), selviaApi] };
});
