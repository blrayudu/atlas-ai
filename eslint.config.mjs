import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ["app/opportunities/page.tsx", "app/acquisition/page.tsx"],
    rules: {
      // These local repository-backed pages hydrate state from browser storage.
      // Keep the existing effect-based hydration pattern lintable while the pages
      // remain local prototypes rather than server-backed data surfaces.
      "react-hooks/set-state-in-effect": "off",
    },
  },
  globalIgnores([".next/**", "node_modules/**"]),
]);

export default eslintConfig;
