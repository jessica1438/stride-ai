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

    const prompt = `You are an expert running coach helping a beginner prepare for their first race. Generate comprehensive race day preparation content.

Runner profile:
- Goal race: ${data.runningGoal}
- Estimated pace: ${data.estimatedPace}
- Target date: ${data.targetDate || "Not set"}
- Runner level: ${data.runnerLevel}
- Recent training: ${data.recentRunsCount || 0} runs logged
${data.averagePace ? `- Recent average pace: ${data.averagePace}` : ""}

Return ONLY a JSON object with these fields:
{
  "pacingStrategy": {
    "targetFinishTime": "estimated finish time range",
    "splits": ["pace guidance for each segment, e.g. 'KM 1-2: 7:30/km — Start conservative, find your rhythm'"],
    "strategyNotes": "2-3 sentences of overall pacing strategy"
  },
  "checklist": {
    "weekBefore": ["5-6 items for the week before the race"],
    "nightBefore": ["5-6 items for the night before"],
    "raceMorning": ["6-8 items for race morning"]
  },
  "whatToExpect": [
    {
      "question": "Common beginner question like 'Where do I stand at the start?'",
      "answer": "Reassuring, practical answer"
    }
  ],
  "postRaceRecovery": {
    "immediately": "What to do right after finishing",
    "firstHour": "First hour recovery tips",
    "firstWeek": "Recovery plan for the first week after the race",
    "celebration": "How to celebrate this achievement!"
  }
}

Include 6-8 what-to-expect Q&As. Address common beginner anxieties. Be warm, encouraging, and practical.`;

    const message = await anthropic.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 4000,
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
    console.error("Race day AI error:", error);
    return NextResponse.json(
      { error: "Failed to generate race day content", details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}
