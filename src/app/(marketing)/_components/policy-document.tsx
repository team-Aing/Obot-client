import Link from "next/link";
import { SiteHeader } from "@/components/layout/site-header";

type Item = { text: string; children: string[] };
type Block = { type: "h1" | "h2" | "h3" | "p"; text: string } | { type: "ol" | "ul"; items: Item[] };

// 약관에 쓰는 서식만 읽는다: # 제목, "1." · "-" 목록, 들여 쓴 "-" 는 바로 위 항목에 속한다
function parse(text: string): Block[] {
  const blocks: Block[] = [];
  for (const line of text.split("\n")) {
    if (!line.trim()) continue;
    const last = blocks.at(-1);
    const heading = line.match(/^(#{1,3}) (.+)$/);
    const item = line.match(/^(\s*)(\d+\.|-) (.+)$/);
    if (heading) {
      blocks.push({ type: `h${heading[1].length}` as "h1" | "h2" | "h3", text: heading[2] });
    } else if (item) {
      const [, indent, mark, body] = item;
      const type = mark === "-" ? "ul" : "ol";
      if (indent && last && "items" in last) last.items.at(-1)?.children.push(body);
      else if (last?.type === type) last.items.push({ text: body, children: [] });
      else blocks.push({ type, items: [{ text: body, children: [] }] });
    } else {
      blocks.push({ type: "p", text: line.trim() });
    }
  }
  return blocks;
}

// 이용약관 같은 긴 글 화면. 피그마 디자인이 없어 로그인 화면 카드 모양을 넓혀 쓴다
export function PolicyDocument({ text }: { text: string }) {
  return (
    <div className="flex flex-1 flex-col bg-canvas">
      <SiteHeader />
      <div className="flex flex-1 flex-col items-center gap-8 px-4 py-10 sm:py-16">
        <article className="w-full max-w-[760px] rounded-[24px] border border-card-line bg-app-surface px-5 py-9 text-[15px] leading-[1.8] break-keep wrap-anywhere text-body sm:px-12 sm:py-12">
          {parse(text).map((block, i) => (
            <BlockView key={i} block={block} />
          ))}
        </article>
        <Link
          href="/login"
          className="inline-flex h-[50px] items-center rounded-[10px] bg-inverse px-[26px] text-base font-bold text-on-inverse"
        >
          로그인으로 돌아가기
        </Link>
      </div>
    </div>
  );
}

function BlockView({ block }: { block: Block }) {
  switch (block.type) {
    case "h1":
      return <h1 className="mb-2 text-[28px] leading-[1.4] font-bold text-ink">{block.text}</h1>;
    case "h2":
      return <h2 className="mt-12 border-t border-card-line pt-8 text-xl leading-[1.4] font-bold text-ink">{block.text}</h2>;
    case "h3":
      return <h3 className="mt-7 mb-2 text-base leading-[1.5] font-bold text-ink">{block.text}</h3>;
    case "p":
      return (
        <p>
          <Inline text={block.text} />
        </p>
      );
    default: {
      const List = block.type;
      return (
        <List className={`flex flex-col gap-1.5 pl-5 ${List === "ol" ? "list-decimal" : "list-disc"}`}>
          {block.items.map((item, i) => (
            <li key={i}>
              <Inline text={item.text} />
              {item.children.length > 0 && (
                <ul className="mt-1.5 flex list-disc flex-col gap-1 pl-5">
                  {item.children.map((child, j) => (
                    <li key={j}>
                      <Inline text={child} />
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </List>
      );
    }
  }
}

function Inline({ text }: { text: string }) {
  return text.split(/(\*\*.+?\*\*|`.+?`)/).map((part, i) => {
    if (part.startsWith("**")) return <strong key={i} className="font-bold text-ink">{part.slice(2, -2)}</strong>;
    if (part.startsWith("`")) return <code key={i} className="rounded-[4px] bg-canvas px-1.5 py-0.5 text-[13px]">{part.slice(1, -1)}</code>;
    return part;
  });
}
