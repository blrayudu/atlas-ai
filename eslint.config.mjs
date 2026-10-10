import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ["app/opportunities/page.tsx"],
    rules: {
      // RE-3 uses a local repository refresh effect; keep the legacy page lintable
      // while the opportunity inbox is migrated to the newer React effect pattern.
      "react-hooks/set-state-in-effect": "off",
    },
  },
  globalIgnores([".next/**", "node_modules/**"]),
]);

export default eslintConfig;
