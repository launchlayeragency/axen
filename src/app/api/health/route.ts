export async function GET() {
  return Response.json({
    status: "ok",
    service: "axentralab",
    timestamp: new Date().toISOString(),
  });
}
