// 올린 데이터 파일(CSV · JSON · JSONL)을 브라우저에서 읽어 레코드·필드 수를 센다

export interface DataFileInfo {
  fileName: string;
  ext: "CSV" | "JSON" | "JSONL";
  recordCount: number;
  fieldCount: number;
}

export const ACCEPT_DATA_FILES = ".csv,.json,.jsonl";

/** 파일 하나에 올릴 수 있는 최대 용량: 50MB */
export const MAX_DATA_FILE_BYTES = 50 * 1024 * 1024;

function keyCount(value: unknown) {
  return value && typeof value === "object" ? Object.keys(value).length : 0;
}

/** 파일을 조각으로 읽으며 진행률(0~1)을 알린다. stream 이 없으면 한 번에 읽는다 */
async function readText(file: File, onProgress?: (ratio: number) => void) {
  if (typeof file.stream !== "function" || !onProgress) {
    const text = await file.text();
    onProgress?.(1);
    return text;
  }
  const reader = file.stream().getReader();
  const decoder = new TextDecoder();
  let text = "";
  let loaded = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    loaded += value.byteLength;
    text += decoder.decode(value, { stream: true });
    onProgress(file.size ? Math.min(1, loaded / file.size) : 1);
  }
  onProgress(1);
  return text + decoder.decode();
}

export async function inspectDataFile(
  file: File,
  onProgress?: (ratio: number) => void,
): Promise<DataFileInfo> {
  const ext = file.name.split(".").pop()?.toUpperCase();
  if (ext !== "CSV" && ext !== "JSON" && ext !== "JSONL") {
    throw new Error("CSV · JSON · JSONL 파일만 올릴 수 있어요");
  }
  if (file.size > MAX_DATA_FILE_BYTES) {
    throw new Error("파일이 50MB를 넘어요. 50MB 이하로 나눠서 올려 주세요");
  }
  const text = await readText(file, onProgress);
  const lines = text.split(/\r?\n/).filter((line) => line.trim() !== "");

  if (ext === "CSV") {
    return {
      fileName: file.name,
      ext,
      recordCount: Math.max(0, lines.length - 1),
      fieldCount: lines[0] ? lines[0].split(",").length : 0,
    };
  }
  if (ext === "JSONL") {
    return {
      fileName: file.name,
      ext,
      recordCount: lines.length,
      fieldCount: lines[0] ? keyCount(JSON.parse(lines[0])) : 0,
    };
  }
  if (ext === "JSON") {
    const data: unknown = JSON.parse(text);
    const rows = Array.isArray(data) ? data : [data];
    return { fileName: file.name, ext, recordCount: rows.length, fieldCount: keyCount(rows[0]) };
  }
  throw new Error("CSV · JSON · JSONL 파일만 올릴 수 있어요");
}

export function fileExt(fileName: string) {
  return fileName.includes(".") ? (fileName.split(".").pop() ?? "").toUpperCase() : "";
}

/** 챗봇 API 주소에 쓰는 이름: faq_v2.json → faq */
export function slugFromFileName(fileName: string) {
  return fileName
    .replace(/\.[^.]+$/, "")
    .replace(/[_-]v\d+$/i, "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}
