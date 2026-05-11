import { NextResponse } from "next/server";
// Demo: any non-empty creds get a fake JWT pair so the UI gates work.
export async function POST(req: Request) {
  const body = await req.json().catch(() => ({} as any));
  if (!body?.email || !body?.password) {
    return NextResponse.json({ detail: "Email and password required." }, { status: 401 });
  }
  return NextResponse.json({ access: "demo-access-token", refresh: "demo-refresh-token" });
}
