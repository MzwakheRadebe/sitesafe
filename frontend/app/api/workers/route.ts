import { NextRequest, NextResponse } from "next/server";
import { workers } from "../_fixtures";

export function GET(req: NextRequest) {
  const q = (req.nextUrl.searchParams.get("q") ?? "").toLowerCase();
  const filtered = q
    ? workers.results.filter((w) =>
        w.full_name.toLowerCase().includes(q) || w.clock_no.toLowerCase().includes(q))
    : workers.results;
  return NextResponse.json({ count: filtered.length, results: filtered });
}
