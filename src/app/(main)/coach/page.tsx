"use client";

import { useState, useRef, useEffect } from "react";
import { useUser } from "@clerk/nextjs";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { Footprints, Send, Loader2 } from "lucide-react";

const quickQuestions = [
  "Modify today's plan",
  "I'm feeling sore",
  "Nutrition advice",
  "Motivate me",
];

export default function CoachPage() {
  const { user } = useUser();
  const convexUser = useQuery(
    api.users.getByClerkId,
    user?.id ? { clerkId: user.id } : "skip"
  );
  const assessment = useQuery(
    api.assessments.getByUserId,
    convexUser?._id ? { userId: convexUser._id } : "skip"
  );
  const trainingPlan = useQuery(
    api.trainingPlans.getActiveByUserId,
    convexUser?._id ? { userId: convexUser._id } : "skip"
  );
  const messages = useQuery(
    api.chatMessages.getByUserId,
    convexUser?._id ? { userId: convexUser._id } : "skip"
  );
  const createMessage = useMutation(api.chatMessages.create);

  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  if (!convexUser || messages === undefined) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Footprints className="w-10 h-10 text-primary animate-pulse" />
      </div>
    );
  }

  const handleSend = async (text?: string) => {
    const messageText = text || input.trim();
    if (!messageText || isLoading) return;

    setInput("");
    setIsLoading(true);

    try {
      await createMessage({
        userId: convexUser._id,
        role: "user",
        content: messageText,
      });

      // Build user context for the AI
      const userContext = assessment ? {
        name: assessment.name,
        runnerLevel: assessment.runnerLevel,
        runningGoal: assessment.runningGoal,
        trainingDaysPerWeek: assessment.trainingDaysPerWeek,
        estimatedPace: assessment.estimatedPace,
        injuries: assessment.injuries,
        targetDate: assessment.targetDate,
        currentWeek: trainingPlan?.currentWeek,
        totalWeeks: trainingPlan?.totalWeeks,
      } : undefined;

      // Pass recent chat history for context
      const chatHistory = messages?.slice(-10).map((m: { role: string; content: string }) => ({
        role: m.role,
        content: m.content,
      }));

      const response = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: messageText, userContext, chatHistory }),
      });

      if (!response.ok) throw new Error("Chat failed");
      const data = await response.json();

      await createMessage({
        userId: convexUser._id,
        role: "assistant",
        content: data.response,
      });
    } catch (error) {
      console.error("Chat error:", error);
      await createMessage({
        userId: convexUser._id,
        role: "assistant",
        content: "Sorry, I'm having trouble responding right now. Please try again in a moment.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-8rem)] md:h-[calc(100vh-3rem)]">
      {/* Header */}
      <div className="mb-4">
        <h1 className="text-2xl font-bold font-[family-name:var(--font-space-grotesk)]">
          AI Coach
        </h1>
        <p className="text-text-muted text-xs mt-1">
          I&apos;m an AI coach, not a doctor. For injuries or medical concerns,
          please consult a healthcare professional.
        </p>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto space-y-3 mb-4">
        {messages.length === 0 && (
          <div className="text-center py-12">
            <Footprints className="w-12 h-12 text-primary/50 mx-auto mb-4" />
            <p className="text-text-secondary text-sm">
              Hey! I&apos;m your AI running coach. Ask me anything about your
              training, nutrition, gear, or how you&apos;re feeling.
            </p>
          </div>
        )}
        {messages.map((msg: { _id: string; role: string; content: string }) => (
          <div
            key={msg._id}
            className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
          >
            <div
              className={`max-w-[80%] px-4 py-3 rounded-2xl text-sm ${
                msg.role === "user"
                  ? "bg-primary text-background rounded-br-md"
                  : "bg-surface border border-border text-text-primary rounded-bl-md"
              }`}
            >
              <p className="whitespace-pre-wrap">{msg.content}</p>
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="flex justify-start">
            <div className="bg-surface border border-border rounded-2xl rounded-bl-md px-4 py-3">
              <Loader2 className="w-4 h-4 text-primary animate-spin" />
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Quick Questions */}
      {messages.length === 0 && (
        <div className="flex flex-wrap gap-2 mb-3">
          {quickQuestions.map((q) => (
            <button
              key={q}
              onClick={() => handleSend(q)}
              className="px-3 py-1.5 bg-surface border border-border rounded-full text-xs text-text-secondary hover:border-primary hover:text-primary"
            >
              {q}
            </button>
          ))}
        </div>
      )}

      {/* Input */}
      <div className="flex gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSend()}
          placeholder="Ask your coach anything..."
          className="flex-1 px-4 py-3 bg-surface border border-border rounded-xl text-text-primary placeholder:text-text-muted focus:outline-none focus:border-primary text-sm"
          disabled={isLoading}
        />
        <button
          onClick={() => handleSend()}
          disabled={!input.trim() || isLoading}
          className="px-4 py-3 bg-primary text-background rounded-xl hover:bg-primary-hover disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <Send className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
