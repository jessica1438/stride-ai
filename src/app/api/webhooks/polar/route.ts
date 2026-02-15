import { NextRequest, NextResponse } from "next/server";

// Polar webhook handler for subscription events
// In production, verify the webhook signature from Polar
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const event = body.type;

    console.log("Polar webhook received:", event);

    // Handle subscription events
    // In a full implementation, you would:
    // 1. Verify the webhook signature
    // 2. Look up the user by their Polar customer email
    // 3. Update their subscription status in Convex
    //
    // Events to handle:
    // - subscription.created -> set status to "active"
    // - subscription.updated -> update status
    // - subscription.canceled -> set status to "cancelled"
    // - subscription.revoked -> set status to "expired"

    switch (event) {
      case "subscription.created":
      case "subscription.updated":
        // Update user subscription to active
        console.log("Subscription activated:", body.data?.id);
        break;
      case "subscription.canceled":
        console.log("Subscription cancelled:", body.data?.id);
        break;
      case "subscription.revoked":
        console.log("Subscription expired:", body.data?.id);
        break;
      default:
        console.log("Unhandled webhook event:", event);
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("Polar webhook error:", error);
    return NextResponse.json(
      { error: "Webhook processing failed" },
      { status: 500 }
    );
  }
}
