import { NextResponse, type NextRequest } from "next/server";
import { getById } from "@/lib/db";
import { buildNameTagPdf } from "@/lib/pdf";

export const runtime = "nodejs";

export async function GET(
  _req: NextRequest,
  ctx: { params: Promise<{ id: string }> },
) {
  const { id } = await ctx.params;

  const reg = await getById(id);
  if (!reg) {
    return new NextResponse("Not Found", { status: 404 });
  }

  const bytes = await buildNameTagPdf(reg);
  const safeRef = reg.refCode.replace(/[^A-Za-z0-9_.-]/g, "_");

  return new NextResponse(new Uint8Array(bytes), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Length": String(bytes.byteLength),
      "Content-Disposition": `attachment; filename="${safeRef}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}
