import { FactExtractionResult } from "./ai";

export interface CandidateFactDTO {
  id: string;
  candidateId: string;
  factType: "EXPERIENCE" | "EDUCATION" | "SKILL" | "PROJECT" | "CERTIFICATION" | "LANGUAGE";
  title: string;
  organization: string | null;
  startDate: string | null;
  endDate: string | null;
  description: string | null;
  sourceEvidence: string;
  isVerifiedByHuman: boolean;
  createdAt: string;
}

export interface CandidateDocumentDTO {
  id: string;
  candidateId: string;
  fileKey: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
  parsingStatus: "PENDING" | "SUCCESS" | "FAILED_EMPTY" | "FAILED_CORRUPT";
  parsingError: string | null;
  createdAt: string;
  downloadUrl?: string;
}

export interface CandidateDTO {
  id: string;
  jobId: string | null;
  fullName: string;
  email: string;
  phone: string | null;
  location: string | null;
  pipelineStatus: "NEW" | "TO_REVIEW" | "INTERVIEW" | "DECISION";
  hiringDecision: "PENDING" | "OFFER_EXTENDED" | "HIRED" | "REJECTED" | "WITHDRAWN";
  isDuplicate: boolean;
  duplicateOfId: string | null;
  factualSummary: string | null;
  retentionExpiresAt: string;
  createdAt: string;
  updatedAt: string;
  document?: CandidateDocumentDTO | null;
  facts?: CandidateFactDTO[];
}

export interface CandidateIngestionResult {
  success: boolean;
  candidateId?: string;
  candidate?: CandidateDTO;
  isDuplicate?: boolean;
  error?: string;
  warning?: string;
}
