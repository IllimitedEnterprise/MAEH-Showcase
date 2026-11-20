import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { loadAccounts } from "../scripts/lib/config.mjs";

function repo(accounts) {
  const root = mkdtempSync(join(tmpdir(), "maeh-config-"));
  mkdirSync(join(root, "config"), { recursive: true });
  writeFileSync(join(root, "config", "accounts.json"), `${JSON.stringify({ schema: 1, accounts }, null, 2)}\n`);
  writeFileSync(join(root, "config", "season.json"), `${JSON.stringify({
    schema: 1, zone: "Europe/Berlin", seasonStart: "2026-10-07", rules: "v1",
    settleMinutes: 30, quietWaitMinutes: 45, healthWakeDays: [],
  }, null, 2)}\n`);
  return root;
}

test("an account's ended date is optional and is read back", () => {
  const root = repo([
    { label: "Alpha", key: "Alpha", fundedDate: "2026-10-01" },
    { label: "Beta", key: "Beta", fundedDate: "2026-10-01", endedDate: "2026-10-20" },
  ]);
  try {
    assert.deepEqual(loadAccounts(root), [
      { label: "Alpha", key: "Alpha", fundedDate: "2026-10-01", endedDate: null, order: 0 },
      { label: "Beta", key: "Beta", fundedDate: "2026-10-01", endedDate: "2026-10-20", order: 1 },
    ]);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test("an ended date before the funding date is refused", () => {
  const root = repo([{ label: "Alpha", key: "Alpha", fundedDate: "2026-10-20", endedDate: "2026-10-01" }]);
  try {
    assert.throws(() => loadAccounts(root), /ends before it was funded/);
  } finally { rmSync(root, { recursive: true, force: true }); }
});
