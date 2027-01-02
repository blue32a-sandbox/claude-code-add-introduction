// Claude Code の PostToolUse フック（Edit / Write の後に実行）。
// 編集したファイルを Prettier でフォーマットする。
// 対象外のファイル（.gitignore・.prettierignore に書いたもの、Prettier が扱えない形式）は何もしない。
// 設定は .claude/settings.json の hooks.PostToolUse。
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

const input = JSON.parse(readFileSync(0, "utf8"));
const filePath = input.tool_input?.file_path;
if (!filePath) process.exit(0);

// プロジェクトの Prettier を node で直接起動する（npx は Windows でシェルが必要になるため使わない）
const projectDir = process.env.CLAUDE_PROJECT_DIR ?? input.cwd;
const require = createRequire(`${projectDir}/package.json`);
const prettierBin = require.resolve("prettier/bin/prettier.cjs");

const result = spawnSync(
  process.execPath,
  [prettierBin, "--write", "--ignore-unknown", "--log-level", "warn", filePath],
  { cwd: projectDir, encoding: "utf8" },
);

if (result.status !== 0) {
  // 構文エラーなどでフォーマットできなかった場合。編集は止めず、内容だけ表示する
  process.stderr.write(result.stderr || result.stdout);
  process.exit(1);
}
