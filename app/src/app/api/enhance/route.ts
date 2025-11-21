import { NextResponse } from "next/server";
import type { EnhancePayload } from "@/types";
import { craftResult } from "@/lib/prompt";

export async function POST(request: Request) {
  try {
    const payload = (await request.json()) as Partial<EnhancePayload>;
    const command = payload?.command?.trim();

    if (!command) {
      return NextResponse.json(
        { error: "Command is required." },
        { status: 400 }
      );
    }

    const result = craftResult(command);
    return NextResponse.json(result);
  } catch (error) {
    console.error("Enhance API error", error);
    return NextResponse.json(
      { error: "Failed to process that creative command." },
      { status: 500 }
    );
  }
}
