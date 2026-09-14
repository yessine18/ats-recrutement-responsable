import { z } from "zod";

/**
 * Zod schema for AI-01 Fact Extraction
 * Strictly extracts facts present in the CV text.
 * No inference of missing skills or unstated traits.
 */

export const ExperienceFactSchema = z.object({
  role: z.string().describe("Job title or role explicitly stated"),
  company: z.string().describe("Company or employer name explicitly stated"),
  startDate: z.string().nullable().describe("Start date or year explicitly stated, else null"),
  endDate: z.string().nullable().describe("End date or year or 'Present' explicitly stated, else null"),
  description: z.string().nullable().describe("Description of responsibilities explicitly stated"),
  technologies: z.array(z.string()).describe("Technologies explicitly associated with this experience"),
  sourceEvidence: z.string().describe("Verbatim excerpt from CV proving this experience"),
});

export const EducationFactSchema = z.object({
  degree: z.string().describe("Degree, diploma, or title explicitly stated"),
  institution: z.string().describe("University, school, or institution name"),
  field: z.string().nullable().describe("Field of study explicitly stated, else null"),
  year: z.string().nullable().describe("Graduation year or dates explicitly stated, else null"),
  sourceEvidence: z.string().describe("Verbatim excerpt from CV proving this education"),
});

export const SkillFactSchema = z.object({
  name: z.string().describe("Technical skill, tool, framework, or platform"),
  category: z.string().nullable().describe("Category if clearly stated (e.g. Frontend, Backend, Cloud)"),
  sourceEvidence: z.string().describe("Verbatim excerpt from CV proving this skill was stated"),
});

export const CertificationFactSchema = z.object({
  name: z.string().describe("Certification name explicitly stated"),
  issuer: z.string().nullable().describe("Issuing organization if stated, else null"),
  date: z.string().nullable().describe("Date or year obtained if stated, else null"),
});

export const FactExtractionSchema = z.object({
  fullName: z.string().describe("Candidate full name explicitly stated"),
  email: z.string().nullable().describe("Contact email explicitly stated, else null"),
  phone: z.string().nullable().describe("Contact phone explicitly stated, else null"),
  location: z.string().nullable().describe("City, country, or location explicitly stated, else null"),
  experiences: z.array(ExperienceFactSchema).default([]),
  education: z.array(EducationFactSchema).default([]),
  skills: z.array(SkillFactSchema).default([]),
  certifications: z.array(CertificationFactSchema).default([]),
  languages: z.array(z.string()).default([]).describe("Languages explicitly listed in CV without inferring proficiency"),
});

export type FactExtractionResult = z.infer<typeof FactExtractionSchema>;
export type ExperienceFact = z.infer<typeof ExperienceFactSchema>;
export type EducationFact = z.infer<typeof EducationFactSchema>;
export type SkillFact = z.infer<typeof SkillFactSchema>;
export type CertificationFact = z.infer<typeof CertificationFactSchema>;
