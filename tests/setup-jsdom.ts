import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// Vitest の globals を使わないので、Testing Library の自動の後片付けは働かない。
// 描画した内容が次のテストに残らないように、ここで呼ぶ。
afterEach(() => {
  cleanup();
});
