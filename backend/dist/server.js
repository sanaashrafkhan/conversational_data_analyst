"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const zod_1 = require("zod");
const db_1 = require("./db");
const queryEngine_1 = require("./queryEngine");
const app = (0, express_1.default)();
const port = Number(process.env.PORT || 3001);
const allowedOrigin = process.env.FRONTEND_ORIGIN || "http://localhost:5173";
const db = new db_1.BankingDatabase();
db.initialize();
const engine = new queryEngine_1.QueryEngine(db);
app.use((0, cors_1.default)({ origin: allowedOrigin }));
app.use(express_1.default.json({ limit: "16kb" }));
app.get("/api/health", (_req, res) => {
    res.json({ success: true, data: { status: "ok" } });
});
const questionSchema = zod_1.z.object({
    question: zod_1.z.string().trim().min(1, "Question is required").max(500, "Question is too long")
});
app.post("/api/analyze", (req, res) => {
    const parsed = questionSchema.safeParse(req.body);
    if (!parsed.success) {
        return res.status(400).json({ success: false, error: { code: "VALIDATION_ERROR", message: parsed.error.issues[0]?.message || "Invalid input" } });
    }
    try {
        const result = engine.analyze(parsed.data.question);
        return res.json({ success: true, data: result });
    }
    catch (error) {
        const message = error instanceof Error ? error.message : "An unexpected error occurred.";
        return res.status(422).json({ success: false, error: { code: "ANALYSIS_ERROR", message } });
    }
});
app.use((_req, res) => {
    res.status(404).json({ success: false, error: { code: "NOT_FOUND", message: "Endpoint not found" } });
});
app.listen(port, () => {
    console.log(`Conversational Analyst API listening on http://localhost:${port}`);
});
