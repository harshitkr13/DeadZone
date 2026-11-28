import { resolve } from "node:path";
import ts from "typescript";
import { expect, test } from "vitest";

test("TypeScript checks the browser entry, Vite config, and tests in strict mode", () => {
  const configPath = resolve("tsconfig.json");
  const { config, error } = ts.readConfigFile(configPath, ts.sys.readFile);
  expect(error).toBeUndefined();

  const project = ts.parseJsonConfigFileContent(config, ts.sys, process.cwd());
  expect(project.errors).toEqual([]);
  expect(project.options.strict).toBe(true);
  expect(project.options.noEmit).toBe(true);
  expect(project.fileNames.map((file) => resolve(file))).toEqual(
    expect.arrayContaining(
      [
        "src/main.ts",
        "vite.config.ts",
        "tests/unit/typecheck-config.test.ts",
      ].map((file) => resolve(file)),
    ),
  );
});
