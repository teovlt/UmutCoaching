import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";
import mongoose from "mongoose";
import { readArchive, restoreArchive } from "../backups/archive.js";
import { backupConfig, isBackupFileName } from "../backups/service.js";
import { connectDB } from "../config/db.js";
import { errorMessage } from "../utils/errors.js";
import { createPrompt } from "../utils/prompt.js";

/**
 * Checks or restores a backup made by the API (see « Sauvegardes » in the README):
 *   restoreBackup <file> --check     decrypt it and list what it holds, change nothing
 *   restoreBackup <file>             restore into collections that are empty
 *   restoreBackup <file> --replace   empty the backup's collections first (asks to type the database name)
 * <file> is a path, or the name of a file in BACKUP_DIR. The key is BACKUP_ENCRYPTION_KEY.
 * Development: `pnpm backup:restore <file> [--check | --replace]`
 * Production:  `docker compose exec api node dist/scripts/restoreBackup.js <file> [--check | --replace]`
 */
const USAGE = "Usage: restoreBackup <file> [--check | --replace]";

const run = async () => {
  const args = process.argv.slice(2);
  const file = args.find((arg) => !arg.startsWith("--"));
  const check = args.includes("--check");
  const replace = args.includes("--replace");
  if (!file) throw new Error(USAGE);

  const { key, dir } = backupConfig();
  if (!key) throw new Error("BACKUP_ENCRYPTION_KEY is unset: it is the only key that opens a backup.");

  const inDir = path.join(dir, file);
  const filePath = existsSync(file) ? file : existsSync(inDir) ? inDir : null;
  if (!filePath) throw new Error(`No such file: ${file}${isBackupFileName(file) ? ` (looked in ${dir} too)` : ""}`);

  const encrypted = await readFile(filePath);
  const summary = [...readArchive(encrypted, key)].map(([name, docs]) => `  ${name}: ${docs.length} documents`);
  console.log(`${path.basename(filePath)} decrypted. It holds:\n${summary.join("\n")}`);
  if (check) return;

  await connectDB();
  // Always set once connected
  const db = mongoose.connection.db as NonNullable<typeof mongoose.connection.db>;
  const prompt = createPrompt();
  try {
    if (replace) {
      const answer = await prompt.ask(
        `--replace deletes the current documents of these collections in "${db.databaseName}". Type the database name to go on: `,
      );
      if (answer.trim() !== db.databaseName) throw new Error("Cancelled: nothing was changed.");
    }
    const restored = await restoreArchive(db, encrypted, key, { replace });
    const total = Object.values(restored).reduce((sum, count) => sum + count, 0);
    console.log(`Restored ${total} documents into "${db.databaseName}". Restart the API: docker compose restart api`);
  } finally {
    prompt.close();
    await mongoose.disconnect();
  }
};

run().catch(async (error) => {
  console.error(errorMessage(error));
  await mongoose.disconnect();
  process.exit(1);
});
