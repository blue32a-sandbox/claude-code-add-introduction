// @ts-check

import js from "@eslint/js";
import { defineConfig, globalIgnores } from "eslint/config";
import eslintConfigPrettier from "eslint-config-prettier/flat";
import globals from "globals";
import tseslint from "typescript-eslint";

export default defineConfig([
  {
    files: ["**/*.{js,cjs,mjs,jsx,ts,cts,mts,tsx}"],
    extends: [js.configs.recommended, tseslint.configs.recommended],
    languageOptions: {
      // 設定ファイルやスクリプトは Node.js で動くため Node.js のグローバル変数を許可する
      globals: globals.node,
    },
  },
  // Next.js が生成するファイルは lint しない（Next.js 用の設定は #8 で追加する）
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts"]),
  // リポジトリの中に作った worktree は、それぞれの worktree の中で lint する
  globalIgnores([".claude/worktrees/**"]),
  // フォーマットは Prettier に任せ、ぶつかる ESLint のルールを止める（最後に置く）
  eslintConfigPrettier,
]);
