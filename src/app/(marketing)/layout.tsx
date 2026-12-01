// 헤더는 화면마다 액션이 달라서 각 page.tsx에서 SiteHeader를 넣는다
export default function MarketingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <main className="flex flex-1 flex-col">{children}</main>;
}
