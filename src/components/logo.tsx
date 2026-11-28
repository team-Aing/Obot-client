// Figma "Logo" 컴포넌트: 로고마크 + Obot 워드마크
export function Logo() {
  return (
    <span className="flex items-center gap-3">
      <span className="flex size-8 items-center justify-center rounded-[8px] bg-inverse text-[17px] leading-none font-black text-on-inverse">
        O
      </span>
      <span className="text-xl leading-[1.2] font-extrabold tracking-[-0.4px] text-inverse">
        Obot
      </span>
    </span>
  );
}
