import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import RootLayout, { metadata } from "@/app/layout";

// <html> を描画するので、jsdom の画面の中ではなく、サーバー側の描画結果で確認する
describe("ルートレイアウト", () => {
  it("日本語のページとして子要素を描画する", () => {
    const html = renderToStaticMarkup(
      createElement(RootLayout, null, createElement("p", null, "本文")),
    );

    expect(html).toContain('<html lang="ja">');
    expect(html).toContain("<body><p>本文</p></body>");
  });

  it("ページのタイトルはシステム名にする", () => {
    expect(metadata.title).toBe("営業日報システム");
  });
});
