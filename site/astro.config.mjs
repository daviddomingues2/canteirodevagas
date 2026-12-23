import { defineConfig } from "astro/config";

export default defineConfig({
  // troque pelo domínio definitivo
  site: "https://canteirodevagas.com.br",
  build: { inlineStylesheets: "always", format: "directory" },
});
