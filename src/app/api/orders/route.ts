
import { NextRequest, NextResponse } from "next/server";
// import { z } from "zod";

export async function POST(request: NextRequest) {
  return NextResponse.json(
    {
      error: "Order creation is not implemented yet.",
    },
    { status: 501 }
  );
}
