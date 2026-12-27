import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { truncateWords } from "@/lib/seo/text";

const SIZE = { width: 1200, height: 630 };
// The brand palette. Satori cannot read CSS variables.
const PARCHMENT = "#FBF3E6";
const COFFEE = "#2E2018";
const TERRACOTTA = "#B5651D";
const OLIVE = "#5B6B3F";
const TAN = "#D9C7AC";

const font = (file: string) => readFile(join(process.cwd(), "app/fonts", file));

let assets: Promise<{ regular: Buffer; bold: Buffer; lora: Buffer; mark: string }> | null = null;
function loadAssets() {
  assets ??= Promise.all([
    font("NotoSansEthiopic-Regular.ttf"),
    font("NotoSansEthiopic-Bold.ttf"),
    font("Lora-SemiBold.ttf"),
    readFile(join(process.cwd(), "public/brand/medbl-mark-color-512.png")),
  ]).then(([regular, bold, lora, mark]) => ({
    regular,
    bold,
    lora,
    mark: `data:image/png;base64,${mark.toString("base64")}`,
  }));
  assets.catch(() => {
    assets = null;
  });
  return assets;
}

/**
 * The picture shown when a page is shared. Every text is shortened to fit, so
 * a long title or line never leaves the frame. Falls back to the brand image.
 */
export async function ogCard(
  request: Request,
  load: () => Promise<{ title: string; lines: string[]; footer: string } | null>,
): Promise<Response> {
  try {
    const content = await load();
    if (!content) return new Response("Not found", { status: 404 });
    const { regular, bold, lora, mark } = await loadAssets();
    const title = truncateWords(content.title, 60);
    const titleSize = title.length > 40 ? 52 : title.length > 22 ? 62 : 76;

    const image = new ImageResponse(
      (
        <div
          style={{
            width: "100%", height: "100%", display: "flex", flexDirection: "column",
            background: PARCHMENT, color: COFFEE, padding: "56px 72px 48px",
            borderLeft: `18px solid ${TERRACOTTA}`, fontFamily: "Lora, Noto Sans Ethiopic",
          }}
        >
          <div
            style={{
              fontSize: titleSize, fontWeight: 700, lineHeight: 1.3, color: TERRACOTTA,
              maxHeight: titleSize * 1.3 * 2, overflow: "hidden", display: "flex",
            }}
          >
            {title}
          </div>
          <div style={{ width: 96, height: 4, background: TERRACOTTA, margin: "24px 0 28px" }} />
          <div style={{ display: "flex", flexDirection: "column", flex: 1, overflow: "hidden" }}>
            {content.lines.slice(0, 3).map((line, index) => (
              <div key={index} style={{ display: "flex", fontSize: 34, lineHeight: 1.65 }}>
                {truncateWords(line, 46)}
              </div>
            ))}
          </div>
          <div
            style={{
              display: "flex", alignItems: "center", justifyContent: "space-between",
              borderTop: `2px solid ${TAN}`, paddingTop: 26,
            }}
          >
            <div style={{ display: "flex", fontSize: 34, fontWeight: 700, color: OLIVE }}>
              {truncateWords(content.footer, 34)}
            </div>
            <div style={{ display: "flex", alignItems: "center", fontSize: 34, fontWeight: 700 }}>
              {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
              <img src={mark} width={52} height={52} style={{ marginRight: 16 }} />
              መድብል · Medbl
            </div>
          </div>
        </div>
      ),
      {
        ...SIZE,
        fonts: [
          { name: "Lora", data: lora, weight: 600 },
          { name: "Noto Sans Ethiopic", data: regular, weight: 400 },
          { name: "Noto Sans Ethiopic", data: bold, weight: 700 },
        ],
      },
    );
    // Drawing happens while the body is read, so read it here, inside the try.
    return new Response(await image.arrayBuffer(), {
      headers: {
        "Content-Type": "image/png",
        "Cache-Control": "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
      },
    });
  } catch (error) {
    console.error("og image failed", error instanceof Error ? error.message : "unknown");
    return Response.redirect(new URL("/opengraph-image.png", request.url), 302);
  }
}
