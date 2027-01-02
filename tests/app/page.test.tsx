import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import Page from "@/app/page";

describe("トップページ", () => {
  it("システム名と Hello Next.js を表示する", () => {
    render(<Page />);

    expect(
      screen.getByRole("heading", { level: 1, name: "営業日報システム" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Hello Next.js")).toBeInTheDocument();
  });
});
