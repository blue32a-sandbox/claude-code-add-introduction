import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import Page from "../../src/app/page.tsx";

// React コンポーネントのテスト環境（#9）が整うまでは、サーバー側の描画結果で確認する
describe("トップページ", () => {
  it("システム名と Hello Next.js を表示する", () => {
    const html = renderToStaticMarkup(createElement(Page));
    expect(html).toContain("<h1>営業日報システム</h1>");
    expect(html).toContain("Hello Next.js");
  });
});
