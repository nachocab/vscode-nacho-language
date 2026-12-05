import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { runTests } from "@vscode/test-electron";

async function main(): Promise<void> {
  const profile = await mkdtemp(join(tmpdir(), "nacho-vscode-"));
  const extensionDevelopmentPath = resolve(__dirname, "../..");

  try {
    await runTests({
      version: process.env.VSCODE_TEST_VERSION,
      cachePath: join(extensionDevelopmentPath, ".vscode-test"),
      extensionDevelopmentPath,
      extensionTestsPath: join(__dirname, "suite/index.js"),
      launchArgs: [
        "--disable-extensions",
        "--user-data-dir", join(profile, "data"),
        "--extensions-dir", join(profile, "extensions"),
      ],
    });
  } finally {
    await rm(profile, { recursive: true, force: true });
  }
}

main().catch((error: unknown) => {
  console.error("VS Code integration tests failed", error);
  process.exitCode = 1;
});
