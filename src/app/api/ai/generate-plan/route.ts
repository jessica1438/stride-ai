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

    const prompt = `You are an expert running coach who creates training plans for beginners. Generate a complete week-by-week training plan based on the following runner profile.

## Runner Profile:
- Runner Level: ${data.runnerLevel}
- Goal: ${data.runningGoal}
- Training Days Per Week: ${data.trainingDaysPerWeek}
- Recommended Plan Duration: ${data.totalWeeks} weeks
- Estimated Easy Pace: ${data.estimatedPace}
- Activity Level: ${data.activityLevel}
- Running Experience: ${data.runningExperience}
- Running Surface: ${data.runningSurface}
${data.injuries ? `- Injuries/Limitations: ${data.injuries}` : ""}
- Preferred Time: ${data.preferredTime}

## Plan Requirements:
- Total weeks: ${data.totalWeeks}
- Training days per week: ${data.trainingDaysPerWeek}
- Follow proper periodization: base building → endurance → speed work → tapering
- Never increase weekly mileage by more than 10%
- Include proper rest days
- Session types: Easy Run, Interval Training, Tempo Run, Long Run, Cross Training, Rest Day, Active Recovery

## Response Format:
Return ONLY a JSON array of session objects. Each session must have these exact fields:
{
  "week": number (1-based),
  "day": number (1-7, where 1=Monday),
  "dayOfWeek": "Monday"|"Tuesday"|etc,
  "sessionType": "Easy Run"|"Interval Training"|"Tempo Run"|"Long Run"|"Cross Training"|"Rest Day"|"Active Recovery",
  "title": "short session title",
  "description": "2-3 sentence description of the workout with specific instructions",
  "durationMinutes": number or null (for rest days),
  "distanceKm": number or null (for rest/cross-training),
  "targetPaceMin": "min:sec/km" or null,
  "targetPaceMax": "min:sec/km" or null,
  "isRestDay": boolean
}

Generate ALL sessions for ALL ${data.totalWeeks} weeks (${data.totalWeeks * 7} total entries, one for each day). Every day of every week must be included. Rest days and Active Recovery count as entries with isRestDay=true.

Make the plan progressive, encouraging, and suitable for a beginner. Include variety in workouts. For the first few weeks, focus heavily on walk/run intervals and easy runs. Gradually build up.`;

    const message = await anthropic.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 16000,
      messages: [{ role: "user", content: prompt }],
    });

    const content = message.content[0];
    if (content.type !== "text") {
      throw new Error("Unexpected response type");
    }

    // Extract JSON from response (handle markdown code blocks)
    let jsonText = content.text.trim();
    if (jsonText.startsWith("```")) {
      jsonText = jsonText.replace(/^```(?:json)?\n?/, "").replace(/\n?```$/, "");
    }

    const sessions = JSON.parse(jsonText);

    return NextResponse.json({ sessions });
  } catch (error) {
    console.error("Plan generation error:", error);
    return NextResponse.json(
      { error: "Failed to generate training plan", details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}
