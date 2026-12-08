import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { getAdminStats } from "@/lib/api/admin";
import { AdminDashboard } from "./admin-dashboard";

// Figma "관리자" 171:1174: RAG 대신 "데이터"라고 부른다
describe("AdminDashboard", () => {
  it("현황 카드와 최근 목록 제목은 피그마대로 데이터라고 쓴다", async () => {
    render(<AdminDashboard initialStats={await getAdminStats("all")} />);
    expect(screen.getByText("데이터")).toBeInTheDocument();
    expect(screen.getByText("최근 만든 데이터")).toBeInTheDocument();
    expect(screen.queryByText(/RAG/)).not.toBeInTheDocument();
  });
});
