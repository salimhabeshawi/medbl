import { TermsContent } from "@/components/terms-content";
import { publicMetadata } from "@/lib/seo/metadata";
import { pageTitle } from "@/lib/seo/text";

export const revalidate = 600;
export const dynamic = "force-static";
export const generateStaticParams = () => [];

export const metadata = publicMetadata({
  path: "/terms",
  title: pageTitle("የአገልግሎት ውሎች"),
  description: "መድብልን ሲጠቀሙ እና የአማርኛ ግጥሞችን ሲያስገቡ የሚመለከቱዎት የአገልግሎት ውሎች፣ የቅጂ መብት እና የግጥም ግምገማ ደንቦች።",
});

export default function Page() {
  return <TermsContent />;
}
