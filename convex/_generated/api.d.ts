/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as assessments from "../assessments.js";
import type * as chatMessages from "../chatMessages.js";
import type * as gearChecklist from "../gearChecklist.js";
import type * as hydrationLogs from "../hydrationLogs.js";
import type * as raceDayChecklist from "../raceDayChecklist.js";
import type * as runLogs from "../runLogs.js";
import type * as trainingPlans from "../trainingPlans.js";
import type * as trainingSessions from "../trainingSessions.js";
import type * as users from "../users.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  assessments: typeof assessments;
  chatMessages: typeof chatMessages;
  gearChecklist: typeof gearChecklist;
  hydrationLogs: typeof hydrationLogs;
  raceDayChecklist: typeof raceDayChecklist;
  runLogs: typeof runLogs;
  trainingPlans: typeof trainingPlans;
  trainingSessions: typeof trainingSessions;
  users: typeof users;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
