import { mockAdminStats } from "../mocks";
import type { AdminStats } from "../types";
import { USE_MOCK, apiFetch } from "./client";

export async function getAdminStats(): Promise<AdminStats> {
  if (USE_MOCK) return mockAdminStats;
  return apiFetch<AdminStats>("/admin/stats");
}
