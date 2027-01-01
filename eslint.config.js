// @ts-check

import js from "@eslint/js";
import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";
import eslintConfigPrettier from "eslint-config-prettier/flat";
import globals from "globals";
import tseslint from "typescript-eslint";

// eslint-config-next は、すべてのファイルに Node.js とブラウザの両方のグローバル変数を許可する。
// 下で場所ごとに分けて許可するため、ここでは外す。
const nextConfigs = [...nextVitals, ...nextTypescript].map((config) =>
  config.languageOptions?.globals
    ? {
        ...config,
        languageOptions: { ...config.languageOptions, globals: {} },
      }
    : config,
);

export default defineConfig([
  ...nextConfigs,
  {
    // eslint-config-next/typescript は no-unused-vars などを警告に下げるので、
    // エラーのままにするため recommended をその後に置く
    files: ["**/*.{js,cjs,mjs,jsx,ts,cts,mts,tsx}"],
    extends: [js.configs.recommended, tseslint.configs.recommended],
  },
  {
    // 設定ファイル・スクリプト・テストは Node.js で動く
    files: ["**/*.{js,cjs,mjs,jsx,ts,cts,mts,tsx}"],
    ignores: ["src/**"],
    languageOptions: { globals: globals.node },
  },
  {
    // src/ にはブラウザで動くクライアントのコードを置く。
    // 同じ src/ に置くサーバーのコードで process などを使っても、TypeScript のファイルでは
    // no-undef が無効（未定義の変数は tsc が検出する）なのでエラーにならない。
    files: ["src/**/*.{js,cjs,mjs,jsx,ts,cts,mts,tsx}"],
    languageOptions: { globals: globals.browser },
  },
  // Next.js が生成するファイルは lint しない
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts"]),
  // リポジトリの中に作った worktree は、それぞれの worktree の中で lint する
  globalIgnores([".claude/worktrees/**"]),
  // フォーマットは Prettier に任せ、ぶつかる ESLint のルールを止める（最後に置く）
  eslintConfigPrettier,
]);
