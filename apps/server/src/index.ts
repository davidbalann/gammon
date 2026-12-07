interface Env {
  ASSETS: Fetcher;
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);

    if (url.pathname === "/api/health") {
      return Response.json({
        ok: true,
        service: "gammon",
        time: new Date().toISOString(),
      });
    }

    // Everything else is the React app
    return env.ASSETS.fetch(req);
  },
} satisfies ExportedHandler<Env>;