import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const SRC = join(__dirname, "..");
const css = readFileSync(join(__dirname, "globals.css"), "utf8");

// `selector { ... }` 블록들에서 선언된 --변수 이름을 모은다
function declaredIn(selector: RegExp) {
  const names = new Set<string>();
  for (const block of css.matchAll(new RegExp(`${selector.source}\\s*\\{([^}]*)\\}`, "g"))) {
    for (const m of block[1].matchAll(/(--[\w-]+)\s*:/g)) names.add(m[1]);
  }
  return names;
}

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return /\.tsx?$/.test(name) && !/\.test\./.test(name) ? [path] : [];
  });
}

describe("다크 모드", () => {
  it("라이트에서 정한 색 변수는 모두 다크 값도 있다", () => {
    const light = declaredIn(/:root/);
    const dark = declaredIn(/\.dark/);
    light.delete("--radius"); // 색이 아님
    expect([...light].filter((name) => !dark.has(name))).toEqual([]);
  });

  it("화면 코드에 테마와 상관없는 고정 색을 쓰지 않는다", () => {
    const fixed = /\b(bg-white|text-black|border-black)\b|-\[#[0-9a-fA-F]/;
    const offenders = sourceFiles(SRC).flatMap((file) =>
      readFileSync(file, "utf8")
        .split("\n")
        .flatMap((line, i) => (fixed.test(line) ? [`${file.slice(SRC.length)}:${i + 1}`] : [])),
    );
    expect(offenders).toEqual([]);
  });
});
