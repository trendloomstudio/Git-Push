import Navbar from "@/components/Navbar";
import Integrations from "@/components/Integrations";
import Footer from "@/components/Footer";

export default function IntegrationsPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-grow pt-16">
        <Integrations />
      </main>
      <Footer />
    </div>
  );
}
