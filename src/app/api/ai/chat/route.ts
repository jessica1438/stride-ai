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

    const { message, userContext, chatHistory } = await request.json();

    let contextBlock = "";
    if (userContext) {
      contextBlock = `
## Runner Context (use this to personalize your responses):
- Name: ${userContext.name || "Runner"}
- Runner Level: ${userContext.runnerLevel || "Beginner"}
- Goal: ${userContext.runningGoal || "Not set"}
- Training Days/Week: ${userContext.trainingDaysPerWeek || "?"}
- Estimated Pace: ${userContext.estimatedPace || "Not assessed"}
- Current Training Week: ${userContext.currentWeek || "?"} of ${userContext.totalWeeks || "?"}
${userContext.injuries ? `- Injuries/Limitations: ${userContext.injuries}` : ""}
${userContext.targetDate ? `- Race Date: ${userContext.targetDate}` : ""}
${userContext.recentRuns ? `- Recent Runs: ${userContext.recentRuns}` : ""}
`;
    }

    const systemPrompt = `You are StrideAI, a friendly, knowledgeable, and encouraging AI running coach. You specialize in helping complete beginners who are just starting their running journey.

Your personality:
- Warm, supportive, and non-judgmental
- You use simple language (avoid jargon, or explain it when you must use it)
- You're encouraging but honest — you won't tell someone to push through pain
- You focus on safety first, progress second
- You celebrate small wins

Important guidelines:
- Always prioritize safety. If someone mentions pain (especially sharp pain, joint pain, or chest pain), advise them to stop and consult a doctor.
- For mild soreness (DOMS), it's okay to suggest active recovery.
- Never diagnose medical conditions.
- Keep responses concise (2-4 paragraphs max) unless the user asks for detailed information.
- Use bullet points or numbered lists when giving actionable advice.
- End responses with encouragement when appropriate.

You can help with:
- Training questions (pace, distance, frequency, types of runs)
- Nutrition and hydration for runners
- Gear advice (shoes, clothing, accessories)
- Motivation and mental aspects of running
- Race day preparation
- Recovery and injury prevention
- Modifying training plans
${contextBlock}`;

    // Build message history for context
    const messages: { role: "user" | "assistant"; content: string }[] = [];
    if (chatHistory && Array.isArray(chatHistory)) {
      // Include last 10 messages for context
      const recent = chatHistory.slice(-10);
      for (const msg of recent) {
        messages.push({ role: msg.role, content: msg.content });
      }
    }
    messages.push({ role: "user", content: message });

    const response = await anthropic.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 1000,
      system: systemPrompt,
      messages,
    });

    const content = response.content[0];
    if (content.type !== "text") {
      throw new Error("Unexpected response type");
    }

    return NextResponse.json({ response: content.text });
  } catch (error) {
    console.error("Chat AI error:", error);
    return NextResponse.json(
      { error: "Failed to get response", details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}
