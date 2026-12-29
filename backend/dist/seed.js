"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const db_1 = require("./db");
const db = new db_1.BankingDatabase();
db.initialize();
const tx = db.connection.transaction(() => {
    db.connection.exec("DELETE FROM transactions; DELETE FROM onboarding_applications; DELETE FROM customers; DELETE FROM branches;");
    const branches = db.connection.prepare("INSERT INTO branches (id,name,region) VALUES (@id,@name,@region)");
    [
        [1, "Central", "North"], [2, "Riverside", "North"], [3, "Westend", "West"], [4, "Harbor", "South"], [5, "Metro", "East"]
    ].forEach(([id, name, region]) => branches.run({ id, name, region }));
    const customers = db.connection.prepare("INSERT INTO customers (id,name,segment,branch_id) VALUES (@id,@name,@segment,@branch_id)");
    const names = ["Apex Logistics", "Bluebird Retail", "Cedar Foods", "Delta Energy", "Evergreen SME", "Falcon Traders", "Greenfield Retail", "Harbor Imports", "Ironwood Ltd", "Juniper Market"];
    names.forEach((name, index) => customers.run({
        id: index + 1, name, segment: index < 3 ? "Corporate" : index < 7 ? "Retail" : "SME", branch_id: (index % 5) + 1
    }));
    const applications = db.connection.prepare("INSERT INTO onboarding_applications (customer_id,branch_id,segment,application_date,status,amount) VALUES (@customer_id,@branch_id,@segment,@application_date,@status,@amount)");
    const statuses = ["Approved", "Approved", "Rejected", "Pending", "Approved", "Approved", "Rejected", "Approved"];
    for (let i = 0; i < 96; i++) {
        const month = (i % 12) + 1;
        const date = `2025-${String(month).padStart(2, "0")}-${String((i % 25) + 1).padStart(2, "0")}`;
        const segment = i % 3 === 0 ? "Retail" : i % 3 === 1 ? "SME" : "Corporate";
        applications.run({ customer_id: (i % 10) + 1, branch_id: (i % 5) + 1, segment, application_date: date, status: statuses[i % statuses.length], amount: 5000 + (i * 137) % 50000 });
    }
    const transactions = db.connection.prepare("INSERT INTO transactions (id,customer_id,transaction_date,amount,transaction_type) VALUES (@id,@customer_id,@transaction_date,@amount,@transaction_type)");
    for (let i = 1; i <= 240; i++) {
        const month = (i % 12) + 1;
        transactions.run({
            id: i, customer_id: (i % 10) + 1, transaction_date: `2025-${String(month).padStart(2, "0")}-${String((i % 25) + 1).padStart(2, "0")}`,
            amount: 1000 + (i * 891) % 100000, transaction_type: i % 5 === 0 ? "Debit" : "Credit"
        });
    }
});
tx();
db.close();
console.log("Banking database seeded successfully.");
