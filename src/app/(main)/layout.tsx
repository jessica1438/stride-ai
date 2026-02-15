import { Sidebar } from "@/components/ui/sidebar";
import { BottomNav } from "@/components/ui/bottom-nav";
import { TopBar } from "@/components/ui/top-bar";
import { SubscriptionGuard } from "@/components/subscription-guard";

export default function MainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-background">
      <Sidebar />
      <TopBar />
      <main className="md:ml-64 pb-20 md:pb-0">
        <div className="max-w-4xl mx-auto px-4 py-6">
          <SubscriptionGuard>{children}</SubscriptionGuard>
        </div>
      </main>
      <BottomNav />
    </div>
  );
}
