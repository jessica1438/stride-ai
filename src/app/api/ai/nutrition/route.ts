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

    const prompt = `You are a sports nutrition advisor for beginner runners. Generate practical, simple meal suggestions and nutrition tips.

Runner profile:
- Weight: ${data.weightKg} kg
- Goal: ${data.runningGoal}
- Training phase: ${data.trainingPhase || "Base Building"}
- Current week: ${data.currentWeek || 1} of ${data.totalWeeks || 12}
- Training days per week: ${data.trainingDaysPerWeek}
${data.targetDate ? `- Race date: ${data.targetDate}` : ""}
${data.isRaceWeek ? "- THIS IS RACE WEEK! Provide carb-loading and race-week specific nutrition." : ""}

Return ONLY a JSON object with these fields:
{
  "phaseSummary": "1-2 sentences about nutritional focus for this training phase",
  "dailyWaterTarget": number (glasses of water recommended, ~250ml each),
  "preRun": ["3 simple pre-run meal/snack ideas (1-2 hours before)"],
  "postRun": ["3 simple post-run recovery meal/snack ideas"],
  "trainingDayMeals": ["3 general training-day meal ideas"],
  "phaseTips": ["3-4 phase-specific nutrition tips as strings"],
  "raceWeekPlan": ${data.isRaceWeek ? '["Day-by-day eating guide for race week, 7 entries for 7 days before race"]' : "null"}
}

Keep meals simple, practical, and affordable — not fancy athlete food. These are everyday beginners.`;

    const message = await anthropic.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 2000,
      messages: [{ role: "user", content: prompt }],
    });

    const content = message.content[0];
    if (content.type !== "text") {
      throw new Error("Unexpected response type");
    }

    let jsonText = content.text.trim();
    if (jsonText.startsWith("```")) {
      jsonText = jsonText.replace(/^```(?:json)?\n?/, "").replace(/\n?```$/, "");
    }

    const results = JSON.parse(jsonText);
    return NextResponse.json(results);
  } catch (error) {
    console.error("Nutrition AI error:", error);
    return NextResponse.json(
      { error: "Failed to generate nutrition advice", details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}
