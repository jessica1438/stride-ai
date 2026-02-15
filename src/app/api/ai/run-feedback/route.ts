import Anthropic from "@anthropic-ai/sdk";
import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "API key not configured", details: "ANTHROPIC_API_KEY environment variable is missing" },
        { status: 500 }
      );
    }
    const anthropic = new Anthropic({ apiKey });

    const data = await request.json();

    const prompt = `You are StrideAI, a friendly running coach for beginners. Give brief feedback (2-3 sentences) on this run.

Run data:
- Distance: ${data.distanceKm} km
- Duration: ${Math.floor(data.durationSeconds / 60)} minutes ${data.durationSeconds % 60} seconds
- Pace: ${data.pacePerKm} min/km
- Feel rating: ${data.feelRating ? ["Struggled", "Tough", "Good", "Great", "Amazing"][data.feelRating - 1] : "Not rated"}
${data.notes ? `- Runner's notes: ${data.notes}` : ""}
${data.plannedSession ? `- This was a planned ${data.plannedSession.sessionType}: ${data.plannedSession.title} (target: ${data.plannedSession.durationMinutes || "?"} min, ${data.plannedSession.distanceKm || "?"} km, pace ${data.plannedSession.targetPaceMin || "?"}-${data.plannedSession.targetPaceMax || "?"}/km)` : "- This was a free run (not linked to a training plan session)"}

Be encouraging, specific, and helpful. If the pace was faster than planned for an easy run, gently remind them to slow down. If they struggled, be supportive. Celebrate achievements.`;

    const message = await anthropic.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 300,
      messages: [{ role: "user", content: prompt }],
    });

    const content = message.content[0];
    if (content.type !== "text") {
      throw new Error("Unexpected response type");
    }

    return NextResponse.json({ feedback: content.text });
  } catch (error) {
    console.error("Run feedback error:", error);
    return NextResponse.json(
      { error: "Failed to generate feedback", details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}
