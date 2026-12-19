import { NextResponse, type NextRequest } from "next/server";
import { readPublicReport } from "@/lib/server/supabase-store";

const notFoundPage = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Report not found · Submeter</title>
  </head>
  <body>
    <main>
      <h1>Report not found or expired</h1>
      <p>Submeter share links expire after 90 days.</p>
      <a href="/#calculator">Run your own estimate</a>
    </main>
  </body>
</html>`;

export async function proxy(request: NextRequest) {
  if (request.method !== "GET" && request.method !== "HEAD")
    return NextResponse.next();

  const segment = request.nextUrl.pathname.split("/")[2] ?? "";
  let id: string;
  try {
    id = decodeURIComponent(segment);
  } catch {
    id = "";
  }
  if (id) {
    try {
      if (await readPublicReport(id.toLowerCase())) return NextResponse.next();
    } catch {
      // Let the report route handle a storage outage through its error boundary.
      return NextResponse.next();
    }
  }

  // Return the status before Cache Components starts streaming the report shell.
  return new NextResponse(notFoundPage, {
    status: 404,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}

export const config = { matcher: "/r/:id" };
