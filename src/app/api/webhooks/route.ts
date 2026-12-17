import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json({
    received: true,
    service: "ABD-ECOM Webhooks Endpoint",
  });
}
