import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// テストは tests/ にまとめ、拡張子で実行環境を分ける。
// ここ（ルート）の設定は、projects のそれぞれに引き継がれる。
export default defineConfig({
  plugins: [react()],
  resolve: {
    // @/* を tsconfig.json の paths のとおりに解決する
    tsconfigPaths: true,
  },
  test: {
    // テストファイルがまだない段階でも失敗にしない
    passWithNoTests: true,
    projects: [
      {
        // API・ロジックのテスト
        test: {
          name: "node",
          environment: "node",
          include: ["tests/**/*.{test,spec}.?(c|m)[jt]s"],
        },
      },
      {
        // 画面（React コンポーネント）のテスト
        test: {
          name: "jsdom",
          environment: "jsdom",
          include: ["tests/**/*.{test,spec}.[jt]sx"],
          setupFiles: ["./tests/setup-jsdom.ts"],
        },
      },
    ],
  },
});
