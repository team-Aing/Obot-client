import type { Metadata } from "next";
import { getMe, getSettings } from "@/lib/api/user";
import { SettingsView } from "./_components/settings-view";

export const metadata: Metadata = { title: "설정" };

// Figma "설정" · "로그아웃 확인" · "계정 삭제 확인"
export default async function SettingsPage() {
  const [user, settings] = await Promise.all([getMe(), getSettings()]);
  return <SettingsView user={user} settings={settings} />;
}
