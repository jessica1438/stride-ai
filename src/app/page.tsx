import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";

export default async function RootPage() {
  const { userId } = await auth();

  if (!userId) {
    redirect("/sign-in");
  }

  // After sign-in, always redirect to dashboard.
  // Dashboard will check if assessment is completed and redirect to /assessment if needed.
  redirect("/dashboard");
}
