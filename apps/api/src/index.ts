import express from "express";
import cors from "cors";
import { PrismaClient } from "@prisma/client";
import { z } from "zod";

const prisma = new PrismaClient();
const app = express();
app.use(cors());
app.use(express.json());

// Health check
app.get("/health", (_req, res) => {
  res.json({ ok: true, message: "RiderReport API is running!" });
});

// Zod schema for input validation
const ReportCreateSchema = z.object({
  stationId: z.string().min(1),
  category: z.enum(["Delay", "Medical", "Disruptive", "Crime", "Hazard"]),
  description: z.string().max(500).optional(),
  dangerLevel: z.number().int().min(1).max(5).default(1),
  mediaUrl: z.string().url().optional(),
});

// List reports (optionally by station)
app.get("/reports", async (req, res) => {
  const { stationId, limit = "50" } = req.query as {
    stationId?: string;
    limit?: string;
  };
  const take = Math.min(parseInt(limit, 10) || 50, 200);
  const data = await prisma.report.findMany({
    where: stationId ? { stationId } : {},
    orderBy: { createdAt: "desc" },
    take,
  });
  res.json(data);
});

// Create a new report
app.post("/reports", async (req, res) => {
  const parsed = ReportCreateSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.flatten() });
  }
  const report = await prisma.report.create({ data: parsed.data });
  res.status(201).json(report);
});

const PORT = Number(process.env.PORT) || 4000;
app.listen(PORT, () => {
  console.log(`✅ API running on http://localhost:${PORT}`);
});