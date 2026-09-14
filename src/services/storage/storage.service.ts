import fs from "fs";
import path from "path";
import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

export interface IStorageService {
  upload(fileKey: string, buffer: Buffer, mimeType: string): Promise<string>;
  getUrl(fileKey: string): Promise<string>;
  getBuffer(fileKey: string): Promise<Buffer>;
  delete(fileKey: string): Promise<void>;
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
    const fullPath = path.join(this.baseDir, fileKey);
    const dir = path.dirname(fullPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    await fs.promises.writeFile(fullPath, buffer);
    return fileKey;
  }

  async getUrl(fileKey: string): Promise<string> {
    // Return relative URL served by Next.js route handler
    return `/api/documents/${fileKey}`;
  }

  async getBuffer(fileKey: string): Promise<Buffer> {
    const fullPath = path.join(this.baseDir, fileKey);
    if (!fs.existsSync(fullPath)) {
      throw new Error(`File not found: ${fileKey}`);
    }
    return fs.promises.readFile(fullPath);
  }

  async delete(fileKey: string): Promise<void> {
    const fullPath = path.join(this.baseDir, fileKey);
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
    const command = new PutObjectCommand({
      Bucket: this.bucket,
      Key: fileKey,
      Body: buffer,
      ContentType: mimeType,
    });
    await this.client.send(command);
    return fileKey;
  }

  async getUrl(fileKey: string): Promise<string> {
    const command = new GetObjectCommand({
      Bucket: this.bucket,
      Key: fileKey,
    });
    // Generate temporary presigned URL valid for 15 minutes
    return getSignedUrl(this.client, command, { expiresIn: 900 });
  }

  async getBuffer(fileKey: string): Promise<Buffer> {
    const command = new GetObjectCommand({
      Bucket: this.bucket,
      Key: fileKey,
    });
    const response = await this.client.send(command);
    if (!response.Body) {
      throw new Error("Empty document response from S3");
    }
    const byteArray = await response.Body.transformToByteArray();
    return Buffer.from(byteArray);
  }

  async delete(fileKey: string): Promise<void> {
    const command = new DeleteObjectCommand({
      Bucket: this.bucket,
      Key: fileKey,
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

  const driver = process.env.STORAGE_DRIVER || "auto";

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
