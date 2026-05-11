import { NextResponse } from "next/server";
export const POST = () => NextResponse.json({
  task_id: "demo-task",
  status: "queued",
  message: "Demo mode: HSE file would generate in ~30s and be emailed when ready.",
});
