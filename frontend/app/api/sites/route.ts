import { NextResponse } from "next/server";
import { sites } from "../_fixtures";
export const GET = () => NextResponse.json(sites);
