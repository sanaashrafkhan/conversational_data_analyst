"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const vitest_1 = require("vitest");
const node_os_1 = __importDefault(require("node:os"));
const node_path_1 = __importDefault(require("node:path"));
const node_fs_1 = __importDefault(require("node:fs"));
const db_1 = require("./db");
const queryEngine_1 = require("./queryEngine");
(0, vitest_1.describe)("QueryEngine", () => {
    let db;
    let engine;
    (0, vitest_1.beforeAll)(() => {
        const dir = node_fs_1.default.mkdtempSync(node_path_1.default.join(node_os_1.default.tmpdir(), "analyst-test-"));
        db = new db_1.BankingDatabase(node_path_1.default.join(dir, "test.db"));
        db.initialize();
        db.connection.exec(`
      INSERT INTO branches(id,name,region) VALUES (1,'Central','North'),(2,'West','West');
      INSERT INTO customers(id,name,segment,branch_id) VALUES
        (1,'Apex','Retail',1),(2,'Bluebird','SME',2);
      INSERT INTO onboarding_applications(customer_id,branch_id,segment,application_date,status,amount) VALUES
        (1,1,'Retail','2025-01-10','Approved',1000),(2,2,'SME','2025-01-11','Rejected',2000),
        (1,1,'Retail','2025-02-10','Approved',3000);
      INSERT INTO transactions(id,customer_id,transaction_date,amount,transaction_type) VALUES
        (1,1,'2025-01-10',100,'Credit'),(2,2,'2025-01-11',500,'Credit');
    `);
        engine = new queryEngine_1.QueryEngine(db);
    });
    (0, vitest_1.afterAll)(() => db.close());
    (0, vitest_1.it)("returns monthly onboarding data as a line chart", () => {
        const result = engine.analyze("Show monthly onboarding applications");
        (0, vitest_1.expect)(result.insightType).toBe("line");
        (0, vitest_1.expect)(result.dataset).toBe("onboarding_applications");
        (0, vitest_1.expect)(result.rows).toHaveLength(2);
    });
    (0, vitest_1.it)("rejects unsupported questions without executing arbitrary SQL", () => {
        (0, vitest_1.expect)(() => engine.analyze("DROP TABLE customers")).toThrow(/could not identify/i);
    });
});
