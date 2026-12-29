import { publicMetadata } from "@/lib/seo/metadata";
import { pageTitle } from "@/lib/seo/text";
import { BrowseView } from "./view";

export const revalidate = 600;
export const dynamic = "force-static";
export const generateStaticParams = () => [];

export const metadata = publicMetadata({
  path: "/browse",
  title: pageTitle("የአማርኛ ግጥሞች እና የገጣሚዎች ማውጫ"),
  description:
    "አማርኛ ግጥሞችን እና ገጣሚዎችን በመጀመሪያ ፊደላቸው ያግኙ፤ አዳዲስ፣ በዚህ ወር በብዛት የተነበቡ እና በጣም የተወደዱ ግጥሞችን በመድብል ያንብቡ።",
});

export default function BrowsePage() {
  return <BrowseView />;
}
