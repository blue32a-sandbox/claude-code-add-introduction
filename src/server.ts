import { createServer } from "node:http";
import { handleRequest } from "./app.ts";

// Cloud Run は待ち受けるポートを環境変数 PORT で渡す
const port = Number(process.env.PORT ?? 8080);

createServer(handleRequest).listen(port, () => {
  console.log(`Listening on port ${port}`);
});
