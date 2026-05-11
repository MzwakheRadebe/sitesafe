import { NextResponse } from "next/server";
import { expiryForecast } from "../../_fixtures";
export const GET = () => NextResponse.json(expiryForecast);
