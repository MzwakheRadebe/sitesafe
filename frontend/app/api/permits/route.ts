import { NextResponse } from "next/server";
import { permits } from "../_fixtures";
export const GET = () => NextResponse.json(permits);
