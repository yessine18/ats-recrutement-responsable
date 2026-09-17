import fs from "fs";
import path from "path";
import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { env } from "@/lib/env";

export interface IStorageService {
  upload(fileKey: string, buffer: Buffer, mimeType: string): Promise<string>;
  getUrl(fileKey: string): Promise<string>;
  getBuffer(fileKey: string): Promise<Buffer>;
  delete(fileKey: string): Promise<void>;
}

export class PathTraversalError extends Error {
  constructor(message = "Accès non autorisé ou chemin de fichier invalide.") {
    super(message);
    this.name = "PathTraversalError";
  }
}

/**
 * Validates that the requested fileKey stays strictly within baseDir.
 * Rejects path traversals (../, encoded variants, absolute paths, null bytes).
 */
export function validateAndResolveLocalPath(baseDir: string, fileKey: string): string {
  if (!fileKey || typeof fileKey !== "string" || fileKey.trim().length === 0) {
    throw new PathTraversalError("Clé de document invalide.");
  }

  // Reject null bytes immediately
  if (fileKey.includes("\0") || fileKey.includes("%00")) {
    throw new PathTraversalError("Caractère nul non autorisé.");
  }

  // Decode URI component safely to detect hidden traversals
  let decoded: string;
  try {
    decoded = decodeURIComponent(fileKey);
  } catch {
    throw new PathTraversalError("Séquence d'encodage invalide.");
  }

  if (decoded.includes("\0")) {
    throw new PathTraversalError("Caractère nul non autorisé.");
  }

  // Reject explicit absolute roots (Unix slash or Windows drive letters like C:\)
  if (path.isAbsolute(decoded) || /^[a-zA-Z]:[\\\/]/.test(decoded) || decoded.startsWith("\\\\")) {
    throw new PathTraversalError("Chemin absolu non autorisé.");
  }

  // Reject relative navigation segments (.. or .) anywhere in the file key
  const segments = decoded.split(/[\\\/]/);
  if (segments.some((seg) => seg === ".." || seg === ".")) {
    throw new PathTraversalError("Navigation relative non autorisée dans le chemin.");
  }

  const normalizedBase = path.resolve(baseDir);
  const resolvedPath = path.resolve(normalizedBase, decoded);

  // Strict containment verification: resolvedPath must be inside normalizedBase
  if (resolvedPath !== normalizedBase && !resolvedPath.startsWith(normalizedBase + path.sep)) {
    throw new PathTraversalError("Tentative d'évasion de répertoire non autorisée.");
  }

  return resolvedPath;
}

/**
 * Validates S3 object keys to prevent path traversal / directory escaping in object storage.
 */
export function validateS3Key(fileKey: string): string {
  if (!fileKey || typeof fileKey !== "string" || fileKey.trim().length === 0) {
    throw new PathTraversalError("Clé S3 invalide.");
  }

  if (fileKey.includes("\0") || fileKey.includes("%00")) {
    throw new PathTraversalError("Caractère nul non autorisé.");
  }

  let decoded: string;
  try {
    decoded = decodeURIComponent(fileKey);
  } catch {
    throw new PathTraversalError("Séquence d'encodage invalide.");
  }

  if (decoded.includes("\0") || decoded.includes("..") || decoded.startsWith("/") || decoded.startsWith("\\")) {
    throw new PathTraversalError("Clé d'objet S3 non autorisée.");
  }

  return decoded;
}

/**
 * Local file storage implementation for development and testing.
 * Stores files in a local `.uploads` folder and serves via Next.js route handler.
 */
export class LocalStorageService implements IStorageService {
  private baseDir: string;

  constructor(baseDir?: string) {
    this.baseDir = baseDir || path.join(process.cwd(), ".uploads");
    if (!fs.existsSync(this.baseDir)) {
      fs.mkdirSync(this.baseDir, { recursive: true });
    }
  }

  async upload(fileKey: string, buffer: Buffer, _mimeType: string): Promise<string> {
    const fullPath = validateAndResolveLocalPath(this.baseDir, fileKey);
    const dir = path.dirname(fullPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    await fs.promises.writeFile(fullPath, buffer);
    return fileKey;
  }

  async getUrl(fileKey: string): Promise<string> {
    // Validate key before formatting URL
    validateAndResolveLocalPath(this.baseDir, fileKey);
    return `/api/documents/${fileKey}`;
  }

  async getBuffer(fileKey: string): Promise<Buffer> {
    const fullPath = validateAndResolveLocalPath(this.baseDir, fileKey);
    if (!fs.existsSync(fullPath)) {
      throw new Error(`Document introuvable: ${fileKey.split("/").pop()}`);
    }
    return fs.promises.readFile(fullPath);
  }

  async delete(fileKey: string): Promise<void> {
    const fullPath = validateAndResolveLocalPath(this.baseDir, fileKey);
    if (fs.existsSync(fullPath)) {
      await fs.promises.unlink(fullPath);
    }
  }
}

/**
 * S3-compatible Object Storage implementation (AWS S3, MinIO, or Cloudflare R2).
 */
export class S3StorageService implements IStorageService {
  private client: S3Client;
  private bucket: string;

  constructor() {
    this.bucket = process.env.S3_BUCKET_NAME || "ats-candidate-cvs";
    this.client = new S3Client({
      endpoint: process.env.S3_ENDPOINT,
      region: process.env.S3_REGION || "eu-west-3",
      credentials: {
        accessKeyId: process.env.S3_ACCESS_KEY || "",
        secretAccessKey: process.env.S3_SECRET_KEY || "",
      },
      forcePathStyle: process.env.S3_FORCE_PATH_STYLE === "true",
    });
  }

  async upload(fileKey: string, buffer: Buffer, mimeType: string): Promise<string> {
    const validKey = validateS3Key(fileKey);
    const command = new PutObjectCommand({
      Bucket: this.bucket,
      Key: validKey,
      Body: buffer,
      ContentType: mimeType,
    });
    await this.client.send(command);
    return validKey;
  }

  async getUrl(fileKey: string): Promise<string> {
    const validKey = validateS3Key(fileKey);
    const command = new GetObjectCommand({
      Bucket: this.bucket,
      Key: validKey,
    });
    // Generate temporary presigned URL valid for 15 minutes
    return getSignedUrl(this.client, command, { expiresIn: 900 });
  }

  async getBuffer(fileKey: string): Promise<Buffer> {
    const validKey = validateS3Key(fileKey);
    const command = new GetObjectCommand({
      Bucket: this.bucket,
      Key: validKey,
    });
    const response = await this.client.send(command);
    if (!response.Body) {
      throw new Error("Empty document response from S3");
    }
    const byteArray = await response.Body.transformToByteArray();
    return Buffer.from(byteArray);
  }

  async delete(fileKey: string): Promise<void> {
    const validKey = validateS3Key(fileKey);
    const command = new DeleteObjectCommand({
      Bucket: this.bucket,
      Key: validKey,
    });
    await this.client.send(command);
  }
}

let storageInstance: IStorageService | null = null;

/**
 * Factory providing the active storage provider.
 * Uses S3 when configured, or seamlessly falls back to LocalStorageService for local dev.
 */
export function getStorageService(): IStorageService {
  if (storageInstance) {
    return storageInstance;
  }

  const driver = env.STORAGE_DRIVER || process.env.STORAGE_DRIVER || "auto";

  if (driver === "local") {
    storageInstance = new LocalStorageService();
    return storageInstance;
  }

  if (driver === "s3" || (process.env.S3_ACCESS_KEY && process.env.S3_SECRET_KEY && process.env.S3_ACCESS_KEY !== "minioadmin")) {
    try {
      storageInstance = new S3StorageService();
      return storageInstance;
    } catch {
      storageInstance = new LocalStorageService();
      return storageInstance;
    }
  }

  // Default to LocalStorage for zero-setup local stability, fallback gracefully
  storageInstance = new LocalStorageService();
  return storageInstance;
}
