import { SignUp } from "@clerk/nextjs";

export default function SignUpPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="w-full max-w-md space-y-8 px-4">
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-bold font-[family-name:var(--font-space-grotesk)] text-text-primary">
            StrideAI
          </h1>
          <p className="text-text-secondary text-sm">
            Start your running journey today
          </p>
        </div>
        <SignUp
          afterSignOutUrl="/"
          signInUrl="/sign-in"
        />
      </div>
    </div>
  );
}
