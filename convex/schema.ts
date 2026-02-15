import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  users: defineTable({
    clerkId: v.string(),
    name: v.string(),
    email: v.string(),
    imageUrl: v.optional(v.string()),
    unitPreference: v.optional(v.union(v.literal("metric"), v.literal("imperial"))),
    trialStartDate: v.optional(v.number()),
    subscriptionStatus: v.optional(
      v.union(
        v.literal("trial"),
        v.literal("active"),
        v.literal("expired"),
        v.literal("cancelled")
      )
    ),
    polarSubscriptionId: v.optional(v.string()),
    createdAt: v.number(),
  }).index("by_clerk_id", ["clerkId"]),

  assessments: defineTable({
    userId: v.id("users"),
    // Step 1 — About You
    name: v.string(),
    age: v.number(),
    gender: v.string(),
    heightCm: v.number(),
    weightKg: v.number(),
    // Step 2 — Fitness Background
    activityLevel: v.string(),
    runningExperience: v.string(),
    longestDistance: v.optional(v.string()),
    otherExercises: v.array(v.string()),
    // Step 3 — Health & Limitations
    injuries: v.optional(v.string()),
    medicalRestrictions: v.boolean(),
    medicalDetails: v.optional(v.string()),
    runningSurface: v.string(),
    // Step 4 — Your Goal
    runningGoal: v.string(),
    targetDate: v.optional(v.string()),
    trainingDaysPerWeek: v.number(),
    preferredTime: v.string(),
    // Step 5 — Gear Check
    hasRunningShoes: v.string(),
    footArchType: v.string(),
    pronation: v.string(),
    // AI Results
    runnerLevel: v.optional(v.string()),
    runnerLevelExplanation: v.optional(v.string()),
    estimatedPace: v.optional(v.string()),
    assessmentSummary: v.optional(v.string()),
    recommendedPlanWeeks: v.optional(v.number()),
    gearRecommendations: v.optional(v.string()),
    completedAt: v.number(),
  }).index("by_user_id", ["userId"]),

  trainingPlans: defineTable({
    userId: v.id("users"),
    assessmentId: v.id("assessments"),
    goal: v.string(),
    totalWeeks: v.number(),
    currentWeek: v.number(),
    startDate: v.string(),
    targetDate: v.optional(v.string()),
    status: v.union(v.literal("active"), v.literal("completed"), v.literal("cancelled")),
    createdAt: v.number(),
  }).index("by_user_id", ["userId"]),

  trainingSessions: defineTable({
    planId: v.id("trainingPlans"),
    userId: v.id("users"),
    week: v.number(),
    day: v.number(),
    dayOfWeek: v.string(),
    sessionType: v.string(),
    title: v.string(),
    description: v.string(),
    durationMinutes: v.optional(v.number()),
    distanceKm: v.optional(v.number()),
    targetPaceMin: v.optional(v.string()),
    targetPaceMax: v.optional(v.string()),
    isRestDay: v.boolean(),
    completed: v.boolean(),
    completedAt: v.optional(v.number()),
  })
    .index("by_plan_id", ["planId"])
    .index("by_user_id", ["userId"])
    .index("by_plan_week", ["planId", "week"]),

  runLogs: defineTable({
    userId: v.id("users"),
    sessionId: v.optional(v.id("trainingSessions")),
    date: v.string(),
    distanceKm: v.number(),
    durationSeconds: v.number(),
    feelRating: v.optional(v.number()),
    notes: v.optional(v.string()),
    aiFeedback: v.optional(v.string()),
    createdAt: v.number(),
  })
    .index("by_user_id", ["userId"])
    .index("by_date", ["userId", "date"]),

  chatMessages: defineTable({
    userId: v.id("users"),
    role: v.union(v.literal("user"), v.literal("assistant")),
    content: v.string(),
    createdAt: v.number(),
  }).index("by_user_id", ["userId"]),

  hydrationLogs: defineTable({
    userId: v.id("users"),
    date: v.string(),
    glasses: v.number(),
    targetGlasses: v.number(),
  }).index("by_user_date", ["userId", "date"]),

  gearChecklist: defineTable({
    userId: v.id("users"),
    itemName: v.string(),
    category: v.string(),
    priority: v.string(),
    checked: v.boolean(),
  }).index("by_user_id", ["userId"]),

  raceDayChecklist: defineTable({
    userId: v.id("users"),
    itemName: v.string(),
    category: v.string(),
    checked: v.boolean(),
  }).index("by_user_id", ["userId"]),
});
