import type { BankingDatabase, QueryRow } from "./db";

export type InsightType = "table" | "bar" | "line" | "kpi";
export type ApiResponse = {
  question: string;
  dataset: string;
  insightType: InsightType;
  title: string;
  answer: string;
  columns: string[];
  rows: QueryRow[];
  chartLabel?: string;
  chartValue?: string;
};

type Intent =
  | "monthly_onboarding"
  | "rejection_by_branch"
  | "segment_compare"
  | "top_customers"
  | "transaction_volume";

const sampleIntents: { intent: Intent; patterns: RegExp[] }[] = [
  {intent:"monthly_onboarding",patterns:[/\bmonthly\b.*\bonboarding\b/i,/bonboarding\b.*\b(month|month(?:ly)?|time)\b/i]},
  {intent:"rejection_by_branch",patterns:[/\b(branch|branches)\b.*\breject/i,/highest\b.*\breject/i]},
  {intent:"segment_compare",patterns:[/\bcompare\b.*\b(retail|sme)\b/i,/\b(retail|sme)\b.*\bvolum/i]},
  {intent:"top_customers",patterns:[/\btop\b.*\bcustomers\b/i,/\bcustomers\b.*\btransaction\b/i]},
  {intent:"transaction_volume",patterns:[/\b(transaction|transactions)\b.*\b(volume|value|total)\b/i]}
];

export class QueryEngine {
  constructor(private db: BankingDatabase) {}

  analyze(question: string): ApiResponse {
    const clean = question.trim();
    if (!clean || clean.length > 500) throw new Error("Question must be between 1 and 500 characters.");

    const match = sampleIntents.find(({patterns}) => patterns.some(pattern => pattern.test(clean)));
    if (!match) {
      throw new Error("I could not identify a supported business question. Try onboarding by month, rejection rate by branch, Retail vs SME volume, or top customers.");
    }

    switch (match.intent) {
      case "monthly_onboarding": return this.monthlyOnboarding(clean);
      case "rejection_by_branch": return this.rejectionByBranch(clean);
      case "segment_compare": return this.segmentCompare(clean);
      case "top_customers": return this.topCustomers(clean);
      case "transaction_volume": return this.transactionVolume(clean);
    }
  }

  private monthlyOnboarding(question:string):ApiResponse {
    const rows=this.db.connection.prepare(`
      SELECT substr(application_date,1,7) AS month, COUNT(*) AS applications
      FROM onboarding_applications GROUP BY substr(application_date,1,7) ORDER BY month
    `).all() as QueryRow[];
    return {question,dataset:"onboarding_applications",insightType:"line",title:"Monthly onboarding applications",
      answer:`There were ${rows.reduce((sum,row)=>sum+Number(row.applications),0)} onboarding applications across 12 months.`,
      columns:["month","applications"],rows,chartLabel:"month",chartValue:"applications"};
  }

  private rejectionByBranch(question:string):ApiResponse {
    const rows=this.db.connection.prepare(`
      SELECT b.name AS branch,
        ROUND(100.0 * SUM(CASE WHEN a.status='Rejected' THEN 1 ELSE 0 END) / COUNT(*),1) AS rejection_rate
      FROM onboarding_applications a JOIN branches b ON b.id=a.branch_id
      GROUP BY b.id,b.name ORDER BY rejection_rate DESC
    `).all() as QueryRow[];
    return {question,dataset:"onboarding_applications + branches",insightType:"bar",title:"Rejection rate by branch",
      answer:`${rows[0]?.branch ?? "Unknown"} has the highest rejection rate at ${rows[0]?.rejection_rate ?? 0}%.`,
      columns:["branch","rejection_rate"],rows,chartLabel:"branch",chartValue:"rejection_rate"};
  }

  private segmentCompare(question:string):ApiResponse {
    const rows=this.db.connection.prepare(`
      SELECT segment, COUNT(*) AS applications
      FROM onboarding_applications WHERE segment IN ('Retail','SME') GROUP BY segment ORDER BY applications DESC
    `).all() as QueryRow[];
    return {question,dataset:"onboarding_applications",insightType:"bar",title:"Retail vs SME onboarding volumes",
      answer:rows.map(row=>`${row.segment}: ${row.applications}`).join("; ")+".",
      columns:["segment","applications"],rows,chartLabel:"segment",chartValue:"applications"};
  }

  private topCustomers(question:string):ApiResponse {
    const rows=this.db.connection.prepare(`
      SELECT c.name AS customer, ROUND(SUM(t.amount),2) AS transaction_value
      FROM transactions t JOIN customers c ON c.id=t.customer_id
      GROUP BY c.id,c.name ORDER BY transaction_value DESC LIMIT 5
    `).all() as QueryRow[];
    return {question,dataset:"transactions + customers",insightType:"table",title:"Top five customers by transaction value",
      answer:`${rows[0]?.customer ?? "Unknown"} leads with a transaction value of ${Number(rows[0]?.transaction_value ?? 0).toLocaleString("en-US")}.`,
      columns:["customer","transaction_value"],rows};
  }

  private transactionVolume(question:string):ApiResponse {
    const row=this.db.connection.prepare(`
      SELECT ROUND(SUM(amount),2) AS total_value, COUNT(*) AS transaction_count
      FROM transactions
    `).get() as QueryRow;
    return {question,dataset:"transactions",insightType:"kpi",title:"Total transaction value",
      answer:`There are ${row.transaction_count} transactions with a combined value of ${Number(row.total_value).toLocaleString("en-US")}.`,
      columns:["total_value","transaction_count"],rows:[row]};
  }
}
