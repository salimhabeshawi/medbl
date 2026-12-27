import { PrivacyContent } from "@/components/privacy-content";
import { publicMetadata } from "@/lib/seo/metadata";
import { pageTitle } from "@/lib/seo/text";

export const revalidate = 600;
export const dynamic = "force-static";
export const generateStaticParams = () => [];

export const metadata = publicMetadata({
  path: "/privacy",
  title: pageTitle("የግላዊነት መመሪያ"),
  description: "መድብል ምን መረጃ እንደሚሰበስብ፣ ለምን እንደሚጠቀምበት እና መረጃዎን እንዴት ማግኘት ወይም ማስሰረዝ እንደሚችሉ የሚገልጽ የግላዊነት መመሪያ።",
});

export default function Page() {
  return <PrivacyContent />;
}
