import { createServer } from "vite";

const host = process.env.HOST ?? "0.0.0.0";
const port = Number(process.env.PORT ?? "5173");

const server = await createServer({
  server: {
    host,
    port,
    strictPort: true,
  },
});

await server.listen();
server.printUrls();

await new Promise(() => {
  /* keep alive */
});
