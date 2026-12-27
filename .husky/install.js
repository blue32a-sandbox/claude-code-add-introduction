// 本番ビルド（Cloud Run のビルドなど）や CI では Git フックをインストールしない
if (process.env.NODE_ENV === "production" || process.env.CI === "true") {
  process.exit(0);
}
const husky = (await import("husky")).default;
console.log(husky());
