/**
 * Upload rules shared by the browser (early feedback) and the server (the
 * actual check). Storage enforces the same type list and size limit on the
 * bucket — see supabase/migrations/20261210000200_file_uploads.sql.
 */
import { WorkError, type UploadRequest } from "@/lib/data/repository";

export const MAX_UPLOAD_BYTES = 50 * 1024 * 1024;
export const MAX_FILES_PER_UPLOAD = 10;

/** extension → MIME type. Browsers often leave the type empty for design files. */
const TYPES: Record<string, string> = {
  pdf: "application/pdf",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  gif: "image/gif",
  heic: "image/heic",
  heif: "image/heif",
  avif: "image/avif",
  mp4: "video/mp4",
  mov: "video/quicktime",
  webm: "video/webm",
  mp3: "audio/mpeg",
  m4a: "audio/mp4",
  wav: "audio/wav",
  zip: "application/zip",
  txt: "text/plain",
  csv: "text/csv",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xls: "application/vnd.ms-excel",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ppt: "application/vnd.ms-powerpoint",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  ai: "application/postscript",
  eps: "application/postscript",
  psd: "image/vnd.adobe.photoshop",
  ttf: "font/ttf",
  otf: "font/otf",
  woff: "font/woff",
  woff2: "font/woff2",
};

const ALLOWED = new Set([
  ...Object.values(TYPES),
  "application/x-zip-compressed",
  "audio/x-wav",
  "application/illustrator",
  "application/x-photoshop",
]);

/** The file's MIME type if it is allowed, otherwise null. Prefers the extension's type when the browser's is missing or generic. */
export function allowedMimeType(fileName: string, browserType: string): string | null {
  const ext = fileName.toLowerCase().split(".").pop() ?? "";
  const byExt = TYPES[ext];
  const type = browserType && browserType !== "application/octet-stream" ? browserType : byExt;
  if (type && ALLOWED.has(type)) return type;
  // Some browsers report e.g. "image/x-photoshop"; trust a known extension instead.
  return byExt ?? null;
}

export const ACCEPT_ATTRIBUTE = Object.keys(TYPES).map((e) => `.${e}`).join(",");
export const ALLOWED_DESCRIPTION = "PDF, images, video, audio, Office documents, design files (AI, EPS, PSD), fonts, ZIP, TXT and CSV";

/** Keep names readable but safe inside a storage path. */
export function storageSafeName(fileName: string): string {
  const cleaned = fileName
    .normalize("NFKD")
    .replace(/[^\w.\- ]+/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .slice(-120);
  return cleaned.replace(/^[.-]+/, "") || "file";
}

/** Same checks the browser makes; the bucket enforces them again. */
export function checkUpload(input: UploadRequest): { mimeType: string } {
  if (!input.fileName.trim()) throw new WorkError("invalid", "The file needs a name.");
  if (input.fileName.length > 255) throw new WorkError("invalid", "File names can be up to 255 characters.");
  if (!(input.sizeBytes > 0)) throw new WorkError("invalid", `${input.fileName} is empty.`);
  if (input.sizeBytes > MAX_UPLOAD_BYTES) throw new WorkError("invalid", `${input.fileName} is larger than 50 MB.`);
  const mimeType = allowedMimeType(input.fileName, input.mimeType);
  if (!mimeType) throw new WorkError("invalid", `${input.fileName} isn't a supported file type.`);
  return { mimeType };
}

