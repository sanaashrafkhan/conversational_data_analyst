import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";

export type QueryRow = Record<string, string | number | null>;

export class BankingDatabase {
  readonly connection: Database.Database;

  constructor(filename = process.env.DB_PATH || path.join(process.cwd(), "banking.db")) {
    fs.mkdirSync(path.dirname(filename), { recursive: true });
    this.connection = new Database(filename);
    this.connection.pragma("journal_mode = WAL");
    this.connection.pragma("foreign_keys = ON");
  }

  initialize(): void {
    const schemaPath = path.join(__dirname, "..", "schema.sql");
    const schema = fs.readFileSync(schemaPath, "utf8");
    this.connection.exec(schema);
  }

  close(): void {
    this.connection.close();
  }
}
