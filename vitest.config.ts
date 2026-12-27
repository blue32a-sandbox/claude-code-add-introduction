import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    // テストは tests/ にまとめる
    include: ["tests/**/*.{test,spec}.?(c|m)[jt]s?(x)"],
    // テストファイルがまだない段階でも失敗にしない
    passWithNoTests: true,
  },
});
