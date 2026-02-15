import Anthropic from "@anthropic-ai/sdk";
import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      console.error("ANTHROPIC_API_KEY is not set");
      return NextResponse.json(
        { error: "API key not configured", details: "ANTHROPIC_API_KEY environment variable is missing" },
        { status: 500 }
      );
    }

    const anthropic = new Anthropic({ apiKey });

    const data = await request.json();

    const prompt = `You are an expert running coach specializing in beginner runners. Analyze the following assessment data for a new runner and provide a detailed, personalized assessment.

## User Profile:
- Name: ${data.name}
- Age: ${data.age}
- Gender: ${data.gender}
- Height: ${data.heightCm}cm
- Weight: ${data.weightKg}kg
- Activity Level: ${data.activityLevel}
- Running Experience: ${data.runningExperience}
${data.longestDistance ? `- Longest Distance Run: ${data.longestDistance}` : ""}
- Other Exercises: ${data.otherExercises.length > 0 ? data.otherExercises.join(", ") : "None"}
${data.injuries ? `- Injuries/Limitations: ${data.injuries}` : ""}
- Medical Restrictions: ${data.medicalRestrictions ? `Yes - ${data.medicalDetails}` : "No"}
- Running Surface: ${data.runningSurface}
- Goal: ${data.runningGoal}
${data.targetDate ? `- Target Date: ${data.targetDate}` : ""}
- Training Days Per Week: ${data.trainingDaysPerWeek}
- Preferred Time: ${data.preferredTime}
- Running Shoes: ${data.hasRunningShoes}
- Foot Arch: ${data.footArchType}
- Pronation: ${data.pronation}

Please respond with a JSON object (and ONLY a JSON object, no other text) with these exact fields:

{
  "runnerLevel": "One of: Beginner Level 1 (Complete Novice), Beginner Level 2 (Some Base Fitness), Beginner Level 3 (Returning Runner), or Intermediate",
  "runnerLevelExplanation": "A 1-2 sentence explanation of why you assigned this level",
  "estimatedPace": "Estimated comfortable easy pace range in both min/km and min/mile format, e.g., '8:30-9:00 min/km (13:40-14:30 min/mile)'",
  "assessmentSummary": "2-3 paragraphs of personalized analysis covering their strengths, areas to be mindful of (especially any injuries/limitations), and an encouraging note about their goal being achievable. Be warm, friendly, and motivating — these are beginners who might be nervous.",
  "recommendedPlanWeeks": "A number (integer) representing the recommended training plan duration in weeks based on their goal and current level",
  "gearRecommendations": "Initial shoe and gear suggestions based on their foot type, pronation, running surface, and experience level. Be specific with shoe type recommendations (stability, neutral, cushioned, etc.) and mention 2-3 specific shoe models they should look at."
}`;

    console.log("Calling Anthropic API...");

    const message = await anthropic.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 2000,
      messages: [{ role: "user", content: prompt }],
    });

    console.log("Anthropic API response received");

    const content = message.content[0];
    if (content.type !== "text") {
      throw new Error("Unexpected response type");
    }

    // Strip markdown code fences if present
    let jsonText = content.text.trim();
    if (jsonText.startsWith("```")) {
      jsonText = jsonText.replace(/^```(?:json)?\s*/, "").replace(/\s*```$/, "");
    }

    const results = JSON.parse(jsonText);

    // Ensure recommendedPlanWeeks is a number
    results.recommendedPlanWeeks = parseInt(results.recommendedPlanWeeks) || 12;

    return NextResponse.json(results);
  } catch (error) {
    console.error("Assessment AI error:", error);
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json(
      { error: "Failed to analyze assessment", details: message },
      { status: 500 }
    );
  }
}
