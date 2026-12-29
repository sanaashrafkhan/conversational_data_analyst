"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.BankingDatabase = void 0;
const better_sqlite3_1 = __importDefault(require("better-sqlite3"));
const node_fs_1 = __importDefault(require("node:fs"));
const node_path_1 = __importDefault(require("node:path"));
class BankingDatabase {
    connection;
    constructor(filename = process.env.DB_PATH || node_path_1.default.join(process.cwd(), "banking.db")) {
        node_fs_1.default.mkdirSync(node_path_1.default.dirname(filename), { recursive: true });
        this.connection = new better_sqlite3_1.default(filename);
        this.connection.pragma("journal_mode = WAL");
        this.connection.pragma("foreign_keys = ON");
    }
    initialize() {
        const schemaPath = node_path_1.default.join(__dirname, "..", "schema.sql");
        const schema = node_fs_1.default.readFileSync(schemaPath, "utf8");
        this.connection.exec(schema);
    }
    close() {
        this.connection.close();
    }
}
exports.BankingDatabase = BankingDatabase;
