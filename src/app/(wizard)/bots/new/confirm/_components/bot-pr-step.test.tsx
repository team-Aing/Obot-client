import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Wizard } from "@/components/wizard";
import { getRagEmbedKey } from "@/lib/api/rag";
import { INITIAL_BOT_DRAFT } from "../../draft";
import { BOT_WIZARD_STEPS } from "../../steps";
import { BotPrStep } from "./bot-pr-step";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/bots/new/confirm",
}));
vi.mock("@/lib/api/rag", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api/rag")>()),
  getRagEmbedKey: vi.fn(async () => ({ key: "obk_live_new", masked: "obk_live_••••" })),
}));

describe("BotPrStep 임베딩 키", () => {
  it("OBot 임베딩 키를 받지 못하면 알려 주고 다시 받을 수 있다", async () => {
    vi.mocked(getRagEmbedKey).mockRejectedValueOnce(new Error("server down"));
    render(
      <Wizard title="봇 만들기" steps={BOT_WIZARD_STEPS} cancelHref="/bots" initialDraft={{ ...INITIAL_BOT_DRAFT, ragId: "rag_1" }} autoNext={false}>
        <BotPrStep />
      </Wizard>,
    );
    expect(await screen.findByRole("alert")).toHaveTextContent("OBot 임베딩 키를 받지 못했어요");
    fireEvent.click(screen.getByRole("button", { name: "다시 받기" }));
    expect(await screen.findByText("obk_live_••••")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
