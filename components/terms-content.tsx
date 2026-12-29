"use client";

import Link from "next/link";
import { useLocale } from "next-intl";
import { BackLink } from "@/components/back-link";
import { T } from "@/components/i18n/localized";

const CONTACT_EMAIL = "contact@medbl.et";

export type TermsLocale = "am" | "en";

type InlineSegment =
  | string
  | { strong: string }
  | { email: string }
  | { label: string; href: string };

type ContentBlock =
  | { type: "p"; content: InlineSegment[] }
  | { type: "ul"; items: InlineSegment[][] };

type TermsSection = {
  id: string;
  number: string;
  title: string;
  blocks: ContentBlock[];
};

type TermsDocument = {
  eyebrow: string;
  title: string;
  lastUpdated: string;
  translationNote?: string;
  tocLabel: string;
  intro: InlineSegment[];
  sections: TermsSection[];
  privacyPrompt: string;
  privacyLinkLabel: string;
};

const TERMS_TITLES: Record<TermsLocale, string> = {
  en: "Terms of Service",
  am: "የአገልግሎት ውሎች",
};

const TERMS_CONTENT: Record<TermsLocale, TermsDocument> = {
  en: {
    eyebrow: "Legal",
    title: TERMS_TITLES.en,
    lastUpdated: "Last updated: September 8, 2026",
    tocLabel: "Contents",
    intro: [
      'Welcome to Medbl ("we," "us," "our," or "the Platform"), a community platform for collecting and sharing Amharic poetry. By creating an account or using Medbl, you agree to these Terms of Service. If you do not agree, please don\'t use the Platform.',
    ],
    sections: [
      {
        id: "what-medbl-is",
        number: "1",
        title: "What Medbl is",
        blocks: [
          {
            type: "p",
            content: [
              "Medbl lets people browse Amharic poems, favorite them, and submit poems — either their own work or the work of another poet — for inclusion in a community-curated collection. All submissions go through moderator review before becoming publicly visible.",
            ],
          },
        ],
      },
      {
        id: "your-account",
        number: "2",
        title: "Your account",
        blocks: [
          {
            type: "ul",
            items: [
              [
                "You must provide a valid email address to register, or sign in via Google.",
              ],
              [
                "You're responsible for keeping your login credentials secure and for all activity under your account.",
              ],
              [
                "You must be old enough to legally consent to these terms in your jurisdiction to create an account.",
              ],
              [
                "We may suspend or terminate accounts that violate these Terms, including repeated false attribution, spam, or abusive behavior toward moderators or other users.",
              ],
            ],
          },
        ],
      },
      {
        id: "submitting-content",
        number: "3",
        title: "Submitting content",
        blocks: [
          {
            type: "p",
            content: [
              "When you submit a poem or poet details to Medbl, you confirm that:",
            ],
          },
          {
            type: "ul",
            items: [
              [
                { strong: "If you submit your own poem:" },
                " you are the author, and you grant Medbl a non-exclusive, worldwide, royalty-free license to display, reproduce, and distribute that poem on the Platform, for as long as it remains published. You retain full ownership and copyright of your own work, and may request its removal at any time (see ",
                { label: "Section 6", href: "#your-content-your-control" },
                ").",
              ],
              [
                { strong: "If you submit another poet's poem:" },
                " you believe in good faith that the attribution is accurate, and you have provided a source to help moderators verify it. You confirm you are not knowingly submitting a poem under a false or fabricated attribution.",
              ],
              [
                "You will not submit content that is unlawful, defamatory, hate speech, or that infringes someone else's copyright without the right to do so.",
              ],
            ],
          },
          {
            type: "p",
            content: [
              "Submissions are not published automatically. A moderator reviews each one before it becomes public, and may accept, reject, or ask for corrections.",
            ],
          },
        ],
      },
      {
        id: "moderation-and-attribution",
        number: "4",
        title: "Moderation and attribution",
        blocks: [
          {
            type: "ul",
            items: [
              [
                'Medbl aims to attribute every poem to a real poet, verified where possible. Poems may be labeled "verified" or "community-attributed" depending on how confident the moderation team is in the attribution.',
              ],
              [
                "We reserve the right to edit minor errors (typos, formatting) in submitted content during moderation, remove content, or mark a poem's attribution as disputed if a credible concern is raised.",
              ],
              [
                "Moderator decisions are made in good faith but are not infallible. If you believe a poem is misattributed or shouldn't be on the Platform, please use the report feature or contact us.",
              ],
            ],
          },
        ],
      },
      {
        id: "copyright-and-takedown",
        number: "5",
        title: "Copyright and takedown requests",
        blocks: [
          {
            type: "p",
            content: [
              'Medbl respects the rights of poets and copyright holders. If you believe content on Medbl infringes your rights — including a poem attributed to you or someone you represent without permission — please use the "Report" feature on the poem\'s page, or contact us directly at ',
              { email: CONTACT_EMAIL },
              ". Include enough detail for us to identify the poem and your relationship to the work. We will review the request and, where warranted, remove or restrict the content while we investigate. A removed poem can be restored for 30 days; after that its text is erased.",
            ],
          },
        ],
      },
      {
        id: "your-content-your-control",
        number: "6",
        title: "Your content, your control",
        blocks: [
          {
            type: "ul",
            items: [
              ["You can favorite and un-favorite poems at any time."],
              [
                "If you submitted a poem yourself (as the poet) and want it removed, contact us or use the report mechanism; we will act on legitimate removal requests from the original author.",
              ],
              [
                "You can update or correct your own poet profile details (name, bio, birth year) at any time from your Profile page.",
              ],
            ],
          },
        ],
      },
      {
        id: "acceptable-use",
        number: "7",
        title: "Acceptable use",
        blocks: [
          {
            type: "p",
            content: ["You agree not to:"],
          },
          {
            type: "ul",
            items: [
              [
                "Impersonate another person or poet, or knowingly misattribute a poem to someone who didn't write it.",
              ],
              [
                "Use the Platform to harass, abuse, or threaten others, including moderators.",
              ],
              [
                "Attempt to bulk-scrape, extract, or republish Medbl's collection without permission.",
              ],
              [
                "Interfere with the Platform's normal operation (e.g. spamming submissions, attempting unauthorized access).",
              ],
            ],
          },
        ],
      },
      {
        id: "disclaimers",
        number: "8",
        title: "Disclaimers",
        blocks: [
          {
            type: "p",
            content: [
              'Medbl is provided "as is." We do our best to keep attribution accurate and the Platform available, but we don\'t guarantee uninterrupted service, and we\'re not liable for errors in community-submitted content, including incorrect attributions that occur despite our moderation process.',
            ],
          },
        ],
      },
      {
        id: "changes",
        number: "9",
        title: "Changes to these Terms",
        blocks: [
          {
            type: "p",
            content: [
              "We may update these Terms from time to time. If we make material changes, we'll make a reasonable effort to notify users (e.g. a notice on the site). Continued use of Medbl after changes take effect means you accept the updated Terms.",
            ],
          },
        ],
      },
      {
        id: "contact",
        number: "10",
        title: "Contact",
        blocks: [
          {
            type: "p",
            content: [
              "Questions about these Terms? Reach us at ",
              { email: CONTACT_EMAIL },
              ".",
            ],
          },
        ],
      },
    ],
    privacyPrompt: "For details on how we handle your data, read our",
    privacyLinkLabel: "Privacy Policy",
  },
  am: {
    eyebrow: "ህጋዊ ሰነድ",
    title: TERMS_TITLES.am,
    lastUpdated: "መጨረሻ የተሻሻለው፦ ጳጉሜን 3፣ 2018 ዓ.ም. (September 8, 2026)",
    translationNote:
      "ይህ የአማርኛ ትርጉም ለግንዛቤ እንዲረዳ የቀረበ ነው። በአማርኛውና በእንግሊዝኛው ትርጓሜ መካከል ልዩነት ቢፈጠር የእንግሊዝኛው ቅጂ የበላይነት ይኖረዋል።",
    tocLabel: "ማውጫ",
    intro: [
      "እንኳን ወደ መድብል («እኛ» ወይም «መድረኩ») በደህና መጡ። መድብል የአማርኛ ግጥሞችን ለመሰብሰብና ለማጋራት የተዘጋጀ የማህበረሰብ መድረክ ነው። መለያ በመፍጠር ወይም መድብልን በመጠቀም እነዚህን የአገልግሎት ውሎች ተቀብለዋል። ከእነዚህ ውሎች ጋር ካልተስማሙ እባክዎ መድረኩን አይጠቀሙ።",
    ],
    sections: [
      {
        id: "what-medbl-is",
        number: "1",
        title: "መድብል ምንድን ነው?",
        blocks: [
          {
            type: "p",
            content: [
              "መድብል ተጠቃሚዎች የአማርኛ ግጥሞችን እንዲያነቡና እንዲያስሱ፣ ተወዳጅ እንዲያደርጉ፣ እንዲሁም የራሳቸውን ወይም የሌላ ገጣሚ ግጥሞች በማህበረሰብ በሚዘጋጀው ስብስብ ውስጥ እንዲካተቱ እንዲያቀርቡ ያስችላል። ማንኛውም የቀረበ ግጥም ለሕዝብ ከመታየቱ በፊት በአወያይ ግምገማ ያልፋል።",
            ],
          },
        ],
      },
      {
        id: "your-account",
        number: "2",
        title: "መለያዎ",
        blocks: [
          {
            type: "ul",
            items: [
              [
                "ለመመዝገብ ትክክለኛ የኢሜይል አድራሻ ማቅረብ ወይም በGoogle መግባት አለብዎት።",
              ],
              [
                "የመግቢያ መረጃዎችዎን በጥንቃቄ የመጠበቅ እና በመለያዎ ስር ለሚፈጸም ማንኛውም እንቅስቃሴ ኃላፊነት የእርስዎ ነው።",
              ],
              [
                "መለያ ለመፍጠር በሚኖሩበት ሀገር ወይም ግዛት ሕግ መሠረት ለእነዚህ ውሎች በሕጋዊ መንገድ ስምምነት ለመስጠት የሚያስችል ዕድሜ ላይ መሆን አለብዎት።",
              ],
              [
                "እነዚህን ውሎች የሚጥሱ መለያዎችን — በተደጋጋሚ የተሳሳተ ደራሲነት መስጠትን፣ አላስፈላጊ ተደጋጋሚ መልዕክቶችን (ስፓም)፣ ወይም በአወያዮችና በሌሎች ተጠቃሚዎች ላይ አጸያፊና ተገቢ ያልሆነ ባህሪ ማሳየትን ጨምሮ — ልናግድ ወይም ልንዘጋ እንችላለን።",
              ],
            ],
          },
        ],
      },
      {
        id: "submitting-content",
        number: "3",
        title: "ይዘት ማቅረብ",
        blocks: [
          {
            type: "p",
            content: [
              "ግጥም ወይም የገጣሚ መረጃ ወደ መድብል ሲያቀርቡ የሚከተሉትን ያረጋግጣሉ፦",
            ],
          },
          {
            type: "ul",
            items: [
              [
                { strong: "የራስዎን ግጥም የሚያቀርቡ ከሆነ፦" },
                " የግጥሙ ደራሲ እርስዎ ነዎት፤ ግጥሙ በመድረኩ ላይ ታትሞ እስካለ ድረስም መድብል በመድረኩ ላይ እንዲያሳየው፣ እንዲያባዛውና እንዲያሰራጨው ብቸኛ ያልሆነ፣ ዓለም አቀፋዊ እና ከክፍያ ነጻ የሆነ ፈቃድ ይሰጣሉ። የሥራዎ ሙሉ ባለቤትነትና የቅጂ መብት በእርስዎ ዘንድ እንደተጠበቀ ይቆያል፤ በማንኛውም ጊዜም እንዲወገድ መጠየቅ ይችላሉ (",
                { label: "ክፍል 6", href: "#your-content-your-control" },
                "ን ይመልከቱ)።",
              ],
              [
                { strong: "የሌላ ገጣሚ ግጥም የሚያቀርቡ ከሆነ፦" },
                " የደራሲነቱ ምደባ ትክክል እንደሆነ በቅን ልቦና ያምናሉ፣ እንዲሁም አወያዮች እንዲያረጋግጡት የሚያግዝ ምንጭ አቅርበዋል። ሆን ብለው ግጥምን በተሳሳተ ወይም በተፈጠረ ደራሲነት እያቀረቡ እንዳልሆነ ያረጋግጣሉ።",
              ],
              [
                "ሕገ-ወጥ፣ ስም አጥፊ፣ የጥላቻ ንግግር የያዘ፣ ወይም ያለ ሕጋዊ ፈቃድ የሌላ ሰውን የቅጂ መብት የሚጥስ ይዘት አያቀርቡም።",
              ],
            ],
          },
          {
            type: "p",
            content: [
              "የቀረቡ ግጥሞች በቀጥታ አይታተሙም። እያንዳንዱ ግጥም ለሕዝብ ከመታየቱ በፊት በአወያይ ይገመገማል፤ አወያዩም ሊቀበለው፣ ውድቅ ሊያደርገው ወይም ማስተካከያ ሊጠይቅ ይችላል።",
            ],
          },
        ],
      },
      {
        id: "moderation-and-attribution",
        number: "4",
        title: "ግምገማ እና ደራሲነት",
        blocks: [
          {
            type: "ul",
            items: [
              [
                "መድብል እያንዳንዱን ግጥም ለእውነተኛ ገጣሚ ለመመደብ እና በተቻለ መጠን ለማረጋገጥ ይተጋል። የአወያዮች ቡድን በደራሲነቱ ላይ ባለው እርግጠኝነት መሠረት ግጥሞች «የተረጋገጠ» ወይም «በማህበረሰብ የተመደበ» ተብለው ሊሰየሙ ይችላሉ።",
              ],
              [
                "በግምገማ ሂደት ወቅት በቀረቡ ይዘቶች ላይ አነስተኛ ስህተቶችን (የፊደል እና የቅርጸት ስህተቶችን) የማረም፣ ይዘትን የማስወገድ፣ ወይም ተዓማኒነት ያለው ጥያቄ ከተነሳ የግጥሙን ደራሲነት «አጠያያቂ» ብሎ የመሰየም መብታችን የተጠበቀ ነው።",
              ],
              [
                "የአወያዮች ውሳኔዎች በቅን ልቦና የሚሰጡ ቢሆኑም ፍጹም ከስህተት የጸዱ ላይሆኑ ይችላሉ። አንድ ግጥም በተሳሳተ ደራሲነት እንደተመደበ ወይም በመድረኩ ላይ መኖር እንደሌለበት ካመኑ እባክዎ የሪፖርት መስጫውን ይጠቀሙ ወይም በቀጥታ ያግኙን።",
              ],
            ],
          },
        ],
      },
      {
        id: "copyright-and-takedown",
        number: "5",
        title: "የቅጂ መብት እና የማስወገድ ጥያቄዎች",
        blocks: [
          {
            type: "p",
            content: [
              "መድብል የገጣሚዎችንና የቅጂ መብት ባለቤቶችን መብት ያከብራል። በመድብል ላይ ያለ ማንኛውም ይዘት — ያለ ፈቃድ ለእርስዎ ወይም ለሚወክሉት ሰው የተመደበ ግጥምን ጨምሮ — መብትዎን የሚጥስ ከሆነ እባክዎ በግጥሙ ገጽ ላይ ያለውን «ሪፖርት አድርግ» የሚለውን አማራጭ ይጠቀሙ ወይም በቀጥታ በ ",
              { email: CONTACT_EMAIL },
              " ያግኙን። ግጥሙን እና ከሥራው ጋር ያለዎትን ግንኙነት ለመለየት የሚያስችል በቂ ዝርዝር መረጃ ያካትቱ። ጥያቄውን ገምግመን አስፈላጊ ሆኖ ሲገኝ ማጣራቱ እስኪጠናቀቅ ድረስ ይዘቱን እናስወግዳለን ወይም እንገድባለን። የተወገደ ግጥም እስከ 30 ቀን ድረስ ሊመለስ ይችላል፤ ከዚያ በኋላ ጽሑፉ ይጠፋል።",
            ],
          },
        ],
      },
      {
        id: "your-content-your-control",
        number: "6",
        title: "ይዘትዎ እና ቁጥጥርዎ",
        blocks: [
          {
            type: "ul",
            items: [
              [
                "ግጥሞችን በማንኛውም ጊዜ ተወዳጅ ማድረግና ከተወዳጆች ዝርዝር ማውጣት ይችላሉ።",
              ],
              [
                "ግጥምን እራስዎ (እንደ ገጣሚ) አቅርበው እንዲወገድ ከፈለጉ ያግኙን ወይም የሪፖርት መስጫውን ይጠቀሙ፤ ከዋናው ደራሲ የሚቀርቡ ተገቢ የማስወገድ ጥያቄዎችን እንፈጽማለን።",
              ],
              [
                "የራስዎን የገጣሚ መገለጫ መረጃዎች (ስም፣ የሕይወት ታሪክ፣ የትውልድ ዓመት) በማንኛውም ጊዜ ከመገለጫ (Profile) ገጽዎ ማዘመን ወይም ማስተካከል ይችላሉ።",
              ],
            ],
          },
        ],
      },
      {
        id: "acceptable-use",
        number: "7",
        title: "ተቀባይነት ያለው አጠቃቀም",
        blocks: [
          {
            type: "p",
            content: ["የሚከተሉትን ላለማድረግ ይስማማሉ፦"],
          },
          {
            type: "ul",
            items: [
              [
                "ሌላ ሰው ወይም ገጣሚ መስሎ መቅረብ፣ ወይም አንድን ግጥም ላልጻፈው ሰው ሆን ብሎ በተሳሳተ መንገድ መመደብ።",
              ],
              [
                "መድረኩን አወያዮችን ጨምሮ ሌሎችን ለማዋከብ፣ ለመስደብ፣ ለመበደል ወይም ለማስፈራራት መጠቀም።",
              ],
              [
                "የመድብልን የግጥም ስብስብ ያለ ፈቃድ በብዛት ለመሰብሰብ (scrape)፣ ለማውጣት ወይም እንደገና ለማተም መሞከር።",
              ],
              [
                "በመድረኩ መደበኛ አሠራር ላይ ጣልቃ መግባት (ለምሳሌ ተደጋጋሚ ያልተፈለጉ ግጥሞችን መላክ ወይም ያልተፈቀደ መዳረሻ ለማግኘት መሞከር)።",
              ],
            ],
          },
        ],
      },
      {
        id: "disclaimers",
        number: "8",
        title: "የኃላፊነት ማስተባበያ",
        blocks: [
          {
            type: "p",
            content: [
              "መድብል «ባለበት ሁኔታ» ይቀርባል። የደራሲነት ምደባ ትክክለኛ እንዲሆንና መድረኩ ተደራሽ ሆኖ እንዲቆይ የተቻለንን ሁሉ ጥረት እናደርጋለን፤ ሆኖም ያልተቋረጠ አገልግሎት ዋስትና አንሰጥም፣ እንዲሁም የግምገማ ሂደታችን ቢኖርም በማህበረሰብ በሚቀርቡ ይዘቶች ላይ ለሚፈጠሩ ስህተቶች (የተሳሳቱ የደራሲነት ምደባዎችን ጨምሮ) ተጠያቂ አይደለንም።",
            ],
          },
        ],
      },
      {
        id: "changes",
        number: "9",
        title: "በእነዚህ ውሎች ላይ የሚደረጉ ለውጦች",
        blocks: [
          {
            type: "p",
            content: [
              "እነዚህን ውሎች ከጊዜ ወደ ጊዜ ልናሻሽላቸው እንችላለን። መሠረታዊ ለውጦች ከተደረጉ ለተጠቃሚዎች ለማሳወቅ ተገቢውን ጥረት እናደርጋለን (ለምሳሌ በድረ-ገጹ ላይ ማስታወቂያ በማውጣት)። ለውጦቹ ተግባራዊ ከሆኑ በኋላ መድብልን መጠቀምዎን መቀጠልዎ የተሻሻሉትን ውሎች እንደተቀበሉ ያመለክታል።",
            ],
          },
        ],
      },
      {
        id: "contact",
        number: "10",
        title: "እውቂያ",
        blocks: [
          {
            type: "p",
            content: [
              "ስለ እነዚህ ውሎች ጥያቄ ካለዎት በ ",
              { email: CONTACT_EMAIL },
              " ያግኙን።",
            ],
          },
        ],
      },
    ],
    privacyPrompt: "መረጃዎን እንዴት እንደምንይዝ ለማወቅ እባክዎ የሚከተለውን ያንብቡ፦",
    privacyLinkLabel: "የግላዊነት መመሪያ",
  },
};

function renderSegments(segments: InlineSegment[]) {
  return segments.map((segment, index) => {
    if (typeof segment === "string") {
      return segment;
    }
    if ("strong" in segment) {
      return (
        <strong key={index} className="font-semibold text-foreground">
          {segment.strong}
        </strong>
      );
    }
    if ("email" in segment) {
      return (
        <a
          key={index}
          href={`mailto:${segment.email}`}
          className="text-primary underline underline-offset-4 break-all hover:opacity-80"
        >
          {segment.email}
        </a>
      );
    }
    return (
      <a
        key={index}
        href={segment.href}
        className="text-primary underline underline-offset-4 hover:opacity-80"
      >
        {segment.label}
      </a>
    );
  });
}

export function TermsContent() {
  const activeLocale = useLocale();
  const locale: TermsLocale = activeLocale === "en" ? "en" : "am";
  const doc = TERMS_CONTENT[locale];

  return (
    <article
      lang={locale}
      className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16"
    >
      <BackLink fallbackHref="/">
        <T ns="Auth" k="backHome" />
      </BackLink>

      <header className="mb-10 border-b border-border/70 pb-8">
        <p
          className={
            locale === "am"
              ? "mb-3 text-xs font-semibold tracking-[0.04em] text-secondary"
              : "mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-secondary"
          }
        >
          {doc.eyebrow}
        </p>
        <h1 className="mb-3 text-4xl font-semibold tracking-tight sm:text-5xl">
          {doc.title}
        </h1>
        <p className="text-sm text-muted-foreground">{doc.lastUpdated}</p>
        {doc.translationNote ? (
          <p className="mt-5 rounded-lg border border-border bg-accent/40 px-4 py-3 text-sm leading-6 text-muted-foreground">
            {doc.translationNote}
          </p>
        ) : null}
      </header>

      <p className="mb-8 text-base leading-8 text-foreground/90">
        {renderSegments(doc.intro)}
      </p>

      <nav
        aria-label={doc.tocLabel}
        className="mb-12 rounded-xl border border-border bg-card p-5 sm:p-6"
      >
        <h2
          className={
            locale === "am"
              ? "mb-3 font-sans text-xs font-semibold tracking-[0.04em] text-muted-foreground"
              : "mb-3 font-sans text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground"
          }
        >
          {doc.tocLabel}
        </h2>
        <ol className="grid gap-x-8 gap-y-2 text-sm sm:grid-cols-2">
          {doc.sections.map((section) => (
            <li key={section.id}>
              <a
                href={`#${section.id}`}
                className="group inline-flex items-baseline gap-2 text-foreground/85 transition-colors hover:text-primary"
              >
                <span className="tabular-nums text-xs font-medium text-muted-foreground group-hover:text-primary">
                  {section.number}.
                </span>
                <span>{section.title}</span>
              </a>
            </li>
          ))}
        </ol>
      </nav>

      <div className="space-y-10 text-base leading-8 text-foreground/90">
        {doc.sections.map((section) => (
          <section
            key={section.id}
            id={section.id}
            className="scroll-mt-24 space-y-4"
          >
            <h2 className="flex items-baseline gap-2.5 text-2xl font-semibold text-foreground">
              <span className="tabular-nums text-lg font-medium text-primary">
                {section.number}.
              </span>
              <span>{section.title}</span>
            </h2>
            {section.blocks.map((block, index) =>
              block.type === "p" ? (
                <p key={index}>{renderSegments(block.content)}</p>
              ) : (
                <ul
                  key={index}
                  className="list-disc space-y-2.5 pl-6 marker:text-muted-foreground"
                >
                  {block.items.map((item, itemIndex) => (
                    <li key={itemIndex}>{renderSegments(item)}</li>
                  ))}
                </ul>
              ),
            )}
          </section>
        ))}
      </div>

      <footer className="mt-14 border-t border-border/70 pt-6 text-sm text-muted-foreground">
        {doc.privacyPrompt}{" "}
        <Link
          href="/privacy"
          className="font-medium text-primary underline underline-offset-4 hover:opacity-80"
        >
          {doc.privacyLinkLabel}
        </Link>
        {locale === "am" ? "።" : "."}
      </footer>
    </article>
  );
}
