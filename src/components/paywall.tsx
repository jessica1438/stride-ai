"use client";

import { Lock, Zap } from "lucide-react";

export function PaywallOverlay() {
  const checkoutUrl = process.env.NEXT_PUBLIC_POLAR_CHECKOUT_URL || "#";

  return (
    <div className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-surface rounded-2xl border border-border p-8 max-w-md w-full text-center">
        <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
          <Lock className="w-8 h-8 text-primary" />
        </div>
        <h2 className="text-xl font-bold font-[family-name:var(--font-space-grotesk)] mb-2">
          Your Free Trial Has Ended
        </h2>
        <p className="text-text-secondary text-sm mb-6">
          Subscribe to keep your training plan, AI coach, and all features.
          Your data is saved and waiting for you.
        </p>
        <div className="bg-background rounded-xl p-4 mb-6 border border-border">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-semibold">StrideAI Pro</span>
            <span className="text-lg font-bold font-[family-name:var(--font-space-grotesk)]">
              $9.99<span className="text-xs font-normal text-text-muted">/mo</span>
            </span>
          </div>
          <ul className="text-xs text-text-secondary space-y-1.5 text-left">
            <li className="flex items-center gap-2"><Zap className="w-3 h-3 text-primary" />Personalized AI training plans</li>
            <li className="flex items-center gap-2"><Zap className="w-3 h-3 text-primary" />Unlimited AI coach conversations</li>
            <li className="flex items-center gap-2"><Zap className="w-3 h-3 text-primary" />Run logging with AI feedback</li>
            <li className="flex items-center gap-2"><Zap className="w-3 h-3 text-primary" />Nutrition &amp; gear recommendations</li>
            <li className="flex items-center gap-2"><Zap className="w-3 h-3 text-primary" />Race day preparation</li>
          </ul>
        </div>
        <a
          href={checkoutUrl}
          className="block w-full py-3 bg-primary text-background font-semibold text-sm rounded-xl hover:bg-primary-hover text-center"
        >
          Subscribe Now
        </a>
        <p className="text-text-muted text-xs mt-3">
          Powered by Polar. Cancel anytime.
        </p>
      </div>
    </div>
  );
}

export function TrialBanner({ daysRemaining }: { daysRemaining: number }) {
  const checkoutUrl = process.env.NEXT_PUBLIC_POLAR_CHECKOUT_URL || "#";

  return (
    <div className="bg-secondary/10 border border-secondary/30 rounded-xl p-3 flex items-center justify-between">
      <p className="text-secondary text-sm">
        Your free trial ends in <strong>{daysRemaining} day{daysRemaining !== 1 ? "s" : ""}</strong>
      </p>
      <a
        href={checkoutUrl}
        className="px-3 py-1.5 bg-secondary text-background text-xs font-medium rounded-lg hover:bg-secondary-hover shrink-0"
      >
        Subscribe
      </a>
    </div>
  );
}
