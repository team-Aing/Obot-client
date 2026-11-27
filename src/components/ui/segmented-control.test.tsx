import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { SegmentedControl } from "./segmented-control";

describe("SegmentedControl", () => {
  it("선택된 항목을 표시하고 클릭 시 onChange 를 호출한다", async () => {
    const onChange = vi.fn();
    render(
      <SegmentedControl
        aria-label="말투"
        value="formal"
        onChange={onChange}
        options={[
          { value: "formal", label: "존댓말" },
          { value: "casual", label: "반말" },
        ]}
      />,
    );

    expect(screen.getByRole("radio", { name: "존댓말" })).toHaveAttribute("aria-checked", "true");
    await userEvent.click(screen.getByRole("radio", { name: "반말" }));
    expect(onChange).toHaveBeenCalledWith("casual");
  });
});
