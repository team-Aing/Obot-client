import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Select } from "./select";

const OPTIONS = [
  { value: "obot", label: "OBot 임베딩 (무료)" },
  { value: "voyage", label: "Voyage" },
];

describe("Select", () => {
  it("OS 기본 목록 대신 직접 그린 목록을 열고, 고르면 값을 알려 주고 닫는다", async () => {
    const onChange = vi.fn();
    const { container } = render(<Select aria-label="임베딩" value="obot" options={OPTIONS} onChange={onChange} />);
    expect(container.querySelector("select")).toBeNull();
    const box = screen.getByRole("combobox", { name: "임베딩" });
    expect(box).toHaveTextContent("OBot 임베딩 (무료)");

    await userEvent.click(box);
    expect(await screen.findByRole("option", { name: "OBot 임베딩 (무료)" })).toHaveAttribute("aria-selected", "true");
    await userEvent.click(screen.getByRole("option", { name: "Voyage" }));
    expect(onChange).toHaveBeenCalledExactlyOnceWith("voyage");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("키보드로도 고른다", async () => {
    const onChange = vi.fn();
    render(<Select aria-label="임베딩" value="obot" options={OPTIONS} onChange={onChange} />);
    await userEvent.tab();
    await userEvent.keyboard("{Enter}");
    await screen.findByRole("listbox");
    await userEvent.keyboard("{ArrowDown}{Enter}");
    expect(onChange).toHaveBeenCalledExactlyOnceWith("voyage");
  });
});
