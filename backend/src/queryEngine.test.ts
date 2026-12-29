import { describe,it,expect,beforeAll,afterAll } from "vitest";
import os from "node:os";
import path from "node:path";
import fs from "node:fs";
import { BankingDatabase } from "./db";
import { QueryEngine } from "./queryEngine";

describe("QueryEngine",()=>{
  let db:BankingDatabase;
  let engine:QueryEngine;

  beforeAll(()=>{
    const dir=fs.mkdtempSync(path.join(os.tmpdir(),"analyst-test-"));
    db=new BankingDatabase(path.join(dir,"test.db"));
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
    engine=new QueryEngine(db);
  });

  afterAll(()=>db.close());

  it("returns monthly onboarding data as a line chart",()=>{
    const result=engine.analyze("Show monthly onboarding applications");
    expect(result.insightType).toBe("line");
    expect(result.dataset).toBe("onboarding_applications");
    expect(result.rows).toHaveLength(2);
  });

  it("rejects unsupported questions without executing arbitrary SQL",()=>{
    expect(()=>engine.analyze("DROP TABLE customers")).toThrow(/could not identify/i);
  });
});
