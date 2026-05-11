import { NextResponse } from "next/server";
import { triage } from "../_fixtures";
export const GET = () => NextResponse.json(triage);
