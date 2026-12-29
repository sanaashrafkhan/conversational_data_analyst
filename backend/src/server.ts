import express from "express";
import cors from "cors";
import { z } from "zod";
import { BankingDatabase } from "./db";
import { QueryEngine } from "./queryEngine";

const app = express();
const port = Number(process.env.PORT || 3001);
const allowedOrigin = process.env.FRONTEND_ORIGIN || "http://localhost:5173";
const db = new BankingDatabase();
db.initialize();
const engine = new QueryEngine(db);

app.use(cors({origin: allowedOrigin}));
app.use(express.json({limit:"16kb"}));

app.get("/api/health", (_req,res) => {
  res.json({success:true,data:{status:"ok"}});
});

const questionSchema=z.object({
  question:z.string().trim().min(1,"Question is required").max(500,"Question is too long")
});

app.post("/api/analyze", (req,res) => {
  const parsed=questionSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({success:false,error:{code:"VALIDATION_ERROR",message:parsed.error.issues[0]?.message || "Invalid input"}});
  }
  try {
    const result=engine.analyze(parsed.data.question);
    return res.json({success:true,data:result});
  } catch (error) {
    const message=error instanceof Error ? error.message : "An unexpected error occurred.";
    return res.status(422).json({success:false,error:{code:"ANALYSIS_ERROR",message}});
  }
});

app.use((_req,res) => {
  res.status(404).json({success:false,error:{code:"NOT_FOUND",message:"Endpoint not found"}});
});

app.listen(port, () => {
  console.log(`Conversational Analyst API listening on http://localhost:${port}`);
});
