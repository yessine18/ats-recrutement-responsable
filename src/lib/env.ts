import { z } from "zod";

export const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  DATABASE_URL: z.string().url().default("postgresql://ats_user:ats_password@localhost:5432/ats_db?schema=public"),
  GEMINI_API_KEY: z.string().min(1).default("placeholder_gemini_api_key"),
  GEMINI_MODEL: z.string().default("gemini-3.5-flash-lite"),
  STORAGE_DRIVER: z.enum(["auto", "local", "s3"]).default("auto"),
  S3_ENDPOINT: z.string().default("http://localhost:9000"),
  S3_REGION: z.string().default("eu-west-3"),
  S3_BUCKET_NAME: z.string().default("ats-candidate-cvs"),
  S3_ACCESS_KEY: z.string().default("minioadmin"),
  S3_SECRET_KEY: z.string().default("minioadmin"),
  S3_FORCE_PATH_STYLE: z.string().default("true"),
  N8N_WEBHOOK_BASE_URL: z.string().default("http://localhost:5678/webhook"),
  N8N_WEBHOOK_SECRET: z.string().default("ats-n8n-shared-secret-placeholder"),
  N8N_INTERVIEW_SCHEDULED_WEBHOOK_URL: z.string().optional(),
  N8N_INTERVIEW_COMPLETED_WEBHOOK_URL: z.string().optional(),
  N8N_INTERVIEW_OVERDUE_WEBHOOK_URL: z.string().optional(),
  INTERVIEW_FEEDBACK_SLA_DAYS: z.coerce.number().positive().default(5),
  CRON_SECRET: z.string().min(16).default("build-placeholder-cron-secret"),
  CALENDAR_ORGANIZER_EMAIL: z.string().email().default("recruitment@zen.com"),
  CALENDAR_ORGANIZER_NAME: z.string().default("ZEN Talent Acquisition"),
  DATA_RETENTION_DAYS: z.coerce.number().default(730),
});

export const env = envSchema.parse(process.env);
