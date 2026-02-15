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

    const prompt = `You are an expert running gear advisor. Generate personalized shoe recommendations and gear essentials for this beginner runner.

Runner profile:
- Foot arch type: ${data.footArchType}
- Pronation: ${data.pronation}
- Running surface: ${data.runningSurface}
- Current shoes: ${data.hasRunningShoes}
- Weight: ${data.weightKg} kg
- Gender: ${data.gender}
- Goal: ${data.runningGoal}
- Training days/week: ${data.trainingDaysPerWeek}

Return ONLY a JSON object with these fields:
{
  "shoes": [
    {
      "name": "Brand Model Name",
      "category": "Best Overall"|"Budget Pick"|"Premium Pick"|"Long Run"|"Speed Work",
      "whyRecommended": "1-2 sentences why this shoe is good for them specifically",
      "priceRange": "$XX-$XXX",
      "bestFor": "Daily trainer"|"Long runs"|"Speed work"|"All-around"
    }
  ],
  "essentials": [
    {
      "item": "Item name",
      "category": "Footwear"|"Clothing"|"Accessories"|"Recovery",
      "priority": "Must Have"|"Nice to Have"|"Later",
      "description": "Brief why they need it"
    }
  ]
}

Include exactly 6 shoe recommendations and 10-12 gear essentials. Be specific with real shoe models that exist. Consider their foot arch, pronation, and surface when recommending.`;

    const message = await anthropic.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 3000,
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
    console.error("Gear AI error:", error);
    return NextResponse.json(
      { error: "Failed to generate gear recommendations", details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}
