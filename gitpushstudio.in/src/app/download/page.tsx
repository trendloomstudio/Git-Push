import Navbar from "@/components/Navbar";
import Download from "@/components/Download";
import Footer from "@/components/Footer";

export default function DownloadPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-grow pt-16">
        <Download />
      </main>
      <Footer />
    </div>
  );
}
