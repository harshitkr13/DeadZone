import { defineConfig } from "eslint/config";
import tseslint from "typescript-eslint";

export default defineConfig(
  { ignores: ["dist/", "coverage/"] },
  {
    files: ["**/*.ts"],
    extends: [tseslint.configs.recommended],
  },
);
