// 올린 데이터 파일(CSV · JSON · JSONL)을 브라우저에서 읽어 레코드·필드 수를 센다

export interface DataFileInfo {
  fileName: string;
  ext: "CSV" | "JSON" | "JSONL";
  recordCount: number;
  fieldCount: number;
}

export const ACCEPT_DATA_FILES = ".csv,.json,.jsonl";

/** 파일 하나에 올릴 수 있는 최대 용량(MB). 운영 서버의 MAX_UPLOAD_MB 와 같아야 한다 */
export const MAX_DATA_FILE_MB = 20;
export const MAX_DATA_FILE_BYTES = MAX_DATA_FILE_MB * 1024 * 1024;

// 따옴표 안의 쉼표 · 줄바꿈은 구분자가 아니다: 줄(레코드) 수와 첫 줄의 열 수를 센다
function csvShape(text: string) {
  let inQuotes = false;
  let rows = 0;
  let cells = 1;
  let firstRowCells = 0;
  let rowHasText = false;
  const endRow = () => {
    if (rowHasText) {
      rows += 1;
      if (rows === 1) firstRowCells = cells;
    }
    cells = 1;
    rowHasText = false;
  };
  for (const ch of text) {
    if (ch === '"') inQuotes = !inQuotes;
    else if (!inQuotes && ch === ",") cells += 1;
    else if (!inQuotes && ch === "\n") {
      endRow();
      continue;
    }
    if (ch !== "\r" && ch.trim() !== "") rowHasText = true;
  }
  endRow();
  return { rows, fields: firstRowCells };
}

// 명세서: JSON 은 객체 배열이거나, 객체 배열 하나를 담은 객체
function jsonRecords(data: unknown): unknown[] {
  if (Array.isArray(data)) return data;
  if (data && typeof data === "object") {
    const arrays = Object.values(data).filter((v) => Array.isArray(v) && v.some((x) => x && typeof x === "object"));
    if (arrays.length === 1) return arrays[0] as unknown[];
  }
  return [data];
}

// 서버처럼 중첩 객체는 price.amount 식으로 펼쳐서 센다 (배열은 그대로 한 필드)
function keyCount(value: unknown, depth = 0): number {
  if (!value || typeof value !== "object" || Array.isArray(value)) return 0;
  return Object.values(value).reduce<number>(
    (sum, v) => sum + (v && typeof v === "object" && !Array.isArray(v) && depth < 8 ? Math.max(1, keyCount(v, depth + 1)) : 1),
    0,
  );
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
    throw new Error(`파일이 ${MAX_DATA_FILE_MB}MB를 넘어요. ${MAX_DATA_FILE_MB}MB 이하로 나눠서 올려 주세요`);
  }
  const text = (await readText(file, onProgress)).replace(/^\uFEFF/, "");
  const lines = text.split(/\r?\n/).filter((line) => line.trim() !== "");

  if (ext === "CSV") {
    const { rows, fields } = csvShape(text);
    if (rows < 2) throw new Error("CSV에 첫 줄(열 이름)과 데이터가 한 줄 이상 있어야 해요");
    return { fileName: file.name, ext, recordCount: rows - 1, fieldCount: fields };
  }
  if (ext === "JSONL") {
    return {
      fileName: file.name,
      ext,
      recordCount: lines.length,
      fieldCount: keyCount(parseJson(lines[0] ?? "", lines[0] ? "1번째 줄이 올바른 JSON이 아니에요" : "JSONL 파일에 데이터가 없어요")),
    };
  }
  if (ext === "JSON") {
    const data = parseJson(text, "올바른 JSON 파일이 아니에요. 괄호와 쉼표를 확인해 주세요");
    const rows = jsonRecords(data);
    if (rows.length === 0) throw new Error("JSON 파일에 데이터가 없어요");
    return { fileName: file.name, ext, recordCount: rows.length, fieldCount: keyCount(rows[0]) };
  }
  throw new Error("CSV · JSON · JSONL 파일만 올릴 수 있어요");
}

// 브라우저의 영어 파서 오류("Unexpected token…") 대신 한국어로 알린다
function parseJson(text: string, message: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(message);
  }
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
