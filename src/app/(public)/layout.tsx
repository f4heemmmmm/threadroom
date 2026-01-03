import { Header } from "@/components/layout";
import { Chatbot } from "@/components/chatbot";
import { AuthProvider } from "@/components/providers";

export default function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthProvider>
      <div className="flex min-h-screen flex-col">
        <Header />
        <main className="flex-1">{children}</main>
        <Chatbot />
      </div>
    </AuthProvider>
  );
}
