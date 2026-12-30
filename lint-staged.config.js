// @ts-check

import { defineConfig } from "lint-staged/config";

// コミット時に、ステージしたファイルだけをフォーマット・lint する。
// glob に「/」を含めないので、サブディレクトリのファイルも対象になる。
// 同じファイルを ESLint と Prettier が同時に書き換えないよう、2つの glob は重ねない。
export default defineConfig({
  "*.{js,cjs,mjs,jsx,ts,cts,mts,tsx}": ["eslint --fix", "prettier --write"],
  "!(*.{js,cjs,mjs,jsx,ts,cts,mts,tsx})": "prettier --write --ignore-unknown",
});
