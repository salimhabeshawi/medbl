import { publicMetadata } from "@/lib/seo/metadata";
import { HomeView, loadHome } from "./view";

// Stored once and shared by every reader: nothing here may depend on who is
// asking. New and changed poems drop the stored copy (lib/public/revalidate.ts).
export const revalidate = 600;
export const dynamic = "force-static";
export const generateStaticParams = () => [];

export const metadata = publicMetadata({
  path: "/home",
  title: "አማርኛ ግጥሞች — አዳዲስ እና ተወዳጅ ግጥሞች | መድብል",
  description:
    "አዳዲስ እና በጣም የተወደዱ አማርኛ ግጥሞችን ያንብቡ፤ በስንኝ፣ በርዕስ፣ በመደብ ወይም በገጣሚ ስም ይፈልጉ። መድብል (Medbl) የአማርኛ ግጥም እና የገጣሚዎች መድረክ።",
});

export default async function Home() {
  return <HomeView {...await loadHome()} />;
}
