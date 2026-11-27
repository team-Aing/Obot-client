import type { Metadata } from "next";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getAdminStats } from "@/lib/api/admin";

export const metadata: Metadata = { title: "서비스 현황" };

export default async function AdminPage() {
  const stats = await getAdminStats();
  const items = [
    { label: "사용자", value: stats.userCount },
    { label: "RAG", value: stats.ragCount },
    { label: "봇", value: stats.botCount },
  ];

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">서비스 현황</h1>
      <div className="grid gap-4 sm:grid-cols-3">
        {items.map((item) => (
          <Card key={item.label}>
            <CardHeader>
              <CardDescription>{item.label}</CardDescription>
              <CardTitle className="text-3xl">{item.value}</CardTitle>
            </CardHeader>
          </Card>
        ))}
      </div>
    </div>
  );
}
