import { describe, expect, it, vi } from "vitest";
import { MAX_DATA_FILE_BYTES, inspectDataFile, slugFromFileName } from "./data-file";

const file = (name: string, body: string) => new File([body], name);

describe("inspectDataFile", () => {
  it("CSV 는 머리글을 빼고 레코드를 세고, 머리글 칸 수를 필드로 센다", async () => {
    const info = await inspectDataFile(file("returns.csv", "a,b,c,d\n1,2,3,4\n5,6,7,8\n\n"));
    expect(info).toEqual({ fileName: "returns.csv", ext: "CSV", recordCount: 2, fieldCount: 4 });
  });

  it("CSV 는 따옴표 안의 쉼표 · 줄바꿈을 구분자로 세지 않고 BOM 을 무시한다", async () => {
    const body = "\uFEFF이름,가격,설명\n김밥,2500,\"참치, 야채\"\n라면,1800,\"국물\n두 줄\"\n";
    expect(await inspectDataFile(file("m.csv", body))).toMatchObject({ recordCount: 2, fieldCount: 3 });
  });

  it("중첩 객체는 price.amount 처럼 펼쳐서 필드로 센다", async () => {
    const info = await inspectDataFile(file("p.json", '[{"name":"a","price":{"amount":1,"cur":"KRW"},"tags":["x"]}]'));
    expect(info.fieldCount).toBe(4);
  });

  it("JSON 은 객체 배열 하나를 담은 객체도 레코드로 센다", async () => {
    const info = await inspectDataFile(file("n.json", '{"items":[{"id":1,"tags":["x"]},{"id":2}]}'));
    expect(info).toMatchObject({ recordCount: 2, fieldCount: 2 });
  });

  it("JSON 배열은 항목 수와 첫 항목의 키 수를 센다", async () => {
    const info = await inspectDataFile(file("faq.json", '[{"q":1,"a":2},{"q":3,"a":4},{"q":5,"a":6}]'));
    expect(info).toMatchObject({ ext: "JSON", recordCount: 3, fieldCount: 2 });
  });

  it("JSONL 은 빈 줄을 빼고 줄 수를 센다", async () => {
    const info = await inspectDataFile(file("s.jsonl", '{"a":1}\n{"a":2}\n'));
    expect(info).toMatchObject({ ext: "JSONL", recordCount: 2, fieldCount: 1 });
  });

  it("읽는 동안 진행률(0~1)을 알려 주고 끝에 1을 알린다", async () => {
    const seen: number[] = [];
    await inspectDataFile(file("a.csv", "x\n1\n2\n"), (ratio) => seen.push(ratio));
    expect(seen.at(-1)).toBe(1);
    expect(seen.every((r) => r >= 0 && r <= 1)).toBe(true);
  });

  it("지원하지 않는 형식이면 에러", async () => {
    await expect(inspectDataFile(file("a.txt", "x"))).rejects.toThrow("CSV · JSON · JSONL");
  });

  // 파일 하나는 20MB 까지: 넘으면 읽지 않고 바로 알려 준다
  it("파일 용량 한도는 20MB 다", () => {
    expect(MAX_DATA_FILE_BYTES).toBe(20 * 1024 * 1024);
  });

  it("20MB 를 넘으면 읽지 않고 에러", async () => {
    const big = file("big.csv", "a\n1\n");
    Object.defineProperty(big, "size", { value: MAX_DATA_FILE_BYTES + 1 });
    const onProgress = vi.fn();
    await expect(inspectDataFile(big, onProgress)).rejects.toThrow("20MB");
    expect(onProgress).not.toHaveBeenCalled();
  });

  it("딱 20MB 는 올릴 수 있다", async () => {
    const edge = file("edge.csv", "a\n1\n");
    Object.defineProperty(edge, "size", { value: MAX_DATA_FILE_BYTES });
    await expect(inspectDataFile(edge)).resolves.toMatchObject({ recordCount: 1 });
  });
});

describe("slugFromFileName", () => {
  it("확장자와 버전 꼬리를 떼고 소문자로 만든다", () => {
    expect(slugFromFileName("returns.csv")).toBe("returns");
    expect(slugFromFileName("faq_v2.json")).toBe("faq");
    expect(slugFromFileName("Shipping Policy.jsonl")).toBe("shipping-policy");
  });
});

describe("inspectDataFile 잘못된 파일", () => {
  it("빈 CSV · 열 이름만 있는 CSV 는 에러", async () => {
    await expect(inspectDataFile(file("a.csv", ""))).rejects.toThrow("데이터가 한 줄 이상");
    await expect(inspectDataFile(file("a.csv", "x,y\n"))).rejects.toThrow("데이터가 한 줄 이상");
  });

  it("깨진 JSON · JSONL 은 영어 파서 오류 대신 한국어로 알린다", async () => {
    await expect(inspectDataFile(file("a.json", "{oops"))).rejects.toThrow("올바른 JSON 파일이 아니에요");
    await expect(inspectDataFile(file("a.jsonl", "{oops}\n"))).rejects.toThrow("1번째 줄이 올바른 JSON이 아니에요");
  });

  it("빈 JSON 배열은 에러", async () => {
    await expect(inspectDataFile(file("a.json", "[]"))).rejects.toThrow("데이터가 없어요");
  });
});
