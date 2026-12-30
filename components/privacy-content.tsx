"use client";

import Link from "next/link";
import { useLocale } from "next-intl";
import { BackLink } from "@/components/back-link";
import { T } from "@/components/i18n/localized";

const CONTACT_EMAIL = "contact@medbl.et";

export type PrivacyLocale = "am" | "en";

type InlineSegment =
  | string
  | { strong: string }
  | { email: string };

type ContentBlock =
  | { type: "h3"; text: string }
  | { type: "p"; content: InlineSegment[] }
  | { type: "ul"; items: InlineSegment[][] };

type PrivacySection = {
  id: string;
  number: string;
  title: string;
  blocks: ContentBlock[];
};

type PrivacyDocument = {
  eyebrow: string;
  title: string;
  lastUpdated: string;
  translationNote?: string;
  tocLabel: string;
  intro: InlineSegment[];
  sections: PrivacySection[];
  termsPrompt: string;
  termsLinkLabel: string;
};

const PRIVACY_CONTENT: Record<PrivacyLocale, PrivacyDocument> = {
  en: {
    eyebrow: "Legal",
    title: "Privacy Policy",
    lastUpdated: "Last updated: December 25, 2026",
    tocLabel: "Contents",
    intro: [
      'This Privacy Policy explains what information Medbl ("we," "us," "our") collects, how we use it, and the choices you have. By using Medbl, you agree to the practices described here.',
    ],
    sections: [
      {
        id: "information-we-collect",
        number: "1",
        title: "Information we collect",
        blocks: [
          { type: "h3", text: "Account information" },
          {
            type: "ul",
            items: [
              ["Email address (required to create an account)"],
              [
                "Password (stored securely and hashed — we never see or store your plain-text password; if you sign in with Google, we don't receive or store your Google password at all)",
              ],
              [
                "If you sign in with Google, we receive basic profile information Google shares with us (such as your email address) to create and link your account.",
              ],
            ],
          },
          {
            type: "h3",
            text: "Poet profile information (optional, only if you choose to add it)",
          },
          {
            type: "ul",
            items: [
              [
                "Amharic name, English name, birth year, and short biography — only collected if you fill in your poet profile on the Profile page, which is required only if you want to submit your own poems.",
              ],
            ],
          },
          { type: "h3", text: "Content you submit" },
          {
            type: "ul",
            items: [
              [
                "Poems, poet details you propose for other poets, reports you file, and poems you favorite.",
              ],
            ],
          },
          { type: "h3", text: "Automatically collected information" },
          {
            type: "ul",
            items: [
              [
                "Basic technical data needed to operate the Platform (such as authentication session tokens), handled by our infrastructure providers described below. We do not run third-party advertising trackers or sell any data to advertisers.",
              ],
              [
                "Usage counts. We count poem views and shares as anonymous daily totals, and we record which signed-in accounts were active on a given day. We use this only to understand how Medbl is used and to keep the site healthy. We do not store an IP address, device fingerprint, or tracking cookie for this, and only the site owner can see it, in aggregated form.",
              ],
              [
                "Saved poems. When you save a poem for offline reading in the installed app, the copy stays on your device. We do not keep a list of what you save. When you open your saved poems online, the app asks Medbl for the current version of those poems, so that corrections and takedowns reach your copy.",
              ],
            ],
          },
        ],
      },
      {
        id: "google-user-data",
        number: "2",
        title: "Google user data",
        blocks: [
          {
            type: "p",
            content: [
              "When you choose Sign in with Google, Medbl receives only your email address, name, and profile picture URL as provided by Google through the basic openid, email, and profile scopes. We use this data only to create and authenticate your account. It is never sold, never used for advertising, never used to train AI models, and never shared except with our infrastructure providers, Supabase for authentication and database, Vercel for hosting, and Resend for email delivery, as needed to run the service. Medbl's use of information received from Google APIs adheres to the Google API Services User Data Policy, including the Limited Use requirements. Data is retained while your account exists and can be deleted on request at ",
              { email: CONTACT_EMAIL },
              ".",
            ],
          },
        ],
      },
      {
        id: "how-we-use-information",
        number: "3",
        title: "How we use your information",
        blocks: [
          { type: "p", content: ["We use your information to:"] },
          {
            type: "ul",
            items: [
              ["Create and manage your account and authenticate your logins."],
              [
                "Let you submit poems, favorite content, and manage your poet profile.",
              ],
              [
                "Route submissions through moderation and contact you about their status (e.g. approved, rejected, needs correction).",
              ],
              [
                "Send account-related emails (e.g. email or password change confirmations) — these are handled automatically by our authentication provider.",
              ],
              [
                "Email you each time your account is signed in to or its password is changed, so you can spot anything that wasn't you. The email contains the time it happened, not your IP address or device. Delivery can occasionally fail, so don't rely on it as your only warning.",
              ],
              [
                "Maintain the security and integrity of the Platform (e.g. investigating reported content or abuse).",
              ],
            ],
          },
          {
            type: "p",
            content: [
              "We do not use your personal information for advertising, and we do not sell your data to third parties.",
            ],
          },
        ],
      },
      {
        id: "who-we-share-with",
        number: "4",
        title: "Who we share information with",
        blocks: [
          {
            type: "p",
            content: [
              "We use the following third-party service providers to operate Medbl. Each processes data on our behalf, under their own security and privacy practices:",
            ],
          },
          {
            type: "ul",
            items: [
              [
                { strong: "Supabase" },
                " — hosts our database, handles authentication (including Google sign-in), and stores account and content data.",
              ],
              [
                { strong: "Vercel" },
                " — hosts and serves the Medbl website.",
              ],
              [
                { strong: "Resend" },
                " — delivers our emails, and receives your email address and the content of each email to do so.",
              ],
              [
                { strong: "Google" },
                ' — provides the optional "Sign in with Google" feature. If you use it, Google processes the authentication request according to its own privacy policy.',
              ],
            ],
          },
          {
            type: "p",
            content: [
              "We do not share your personal information with any other third party except:",
            ],
          },
          {
            type: "ul",
            items: [
              [
                "When required by law, legal process, or to protect the rights, safety, or property of Medbl, our users, or the public.",
              ],
              [
                "If Medbl is involved in a merger, acquisition, or transfer of assets, in which case we'll make reasonable efforts to notify users.",
              ],
            ],
          },
        ],
      },
      {
        id: "public-information",
        number: "5",
        title: "Public information",
        blocks: [
          {
            type: "p",
            content: [
              "Content you submit and get approved (poems, and if you're a poet, your poet profile details you choose to fill in) becomes publicly visible on the Platform — that's the nature of a public poetry archive. Your account email address itself is never shown publicly.",
            ],
          },
        ],
      },
      {
        id: "your-choices-and-rights",
        number: "6",
        title: "Your choices and rights",
        blocks: [
          {
            type: "ul",
            items: [
              [
                { strong: "Access and correction:" },
                " you can view and update your poet profile details, email, and password at any time from your Profile page.",
              ],
              [
                { strong: "Deletion:" },
                " you can request deletion of your account and associated personal data by contacting us at ",
                { email: CONTACT_EMAIL },
                ". Note that publicly published poems attributed to you (or to a poet you represent) may be retained if their removal would misrepresent the historical/cultural record — we'll work with you in good faith on what's appropriate given the situation.",
              ],
              [
                { strong: "Favorites:" },
                " you can remove any poem from your favorites at any time; this data is private to your account.",
              ],
            ],
          },
        ],
      },
      {
        id: "data-retention",
        number: "7",
        title: "Data retention",
        blocks: [
          {
            type: "p",
            content: [
              "We retain account and content data for as long as your account is active, or as needed to provide the Platform's services. If you delete your account, we'll remove personal account data within a reasonable period, except where retention is needed for legal, security, or legitimate archival reasons as described above.",
            ],
          },
          {
            type: "p",
            content: [
              "When a poem is removed from Medbl, moderators can restore it for 30 days. After that its text is erased from our database, and older backups expire on their own schedule. We keep a numeric fingerprint of it, which is not readable text, so that moderators notice if the same poem is sent again. If the poem was in your favorites, you keep a note with its title and poet until you clear it. If you submitted the poem, your own copy stays in your submissions.",
            ],
          },
        ],
      },
      {
        id: "security",
        number: "8",
        title: "Security",
        blocks: [
          {
            type: "p",
            content: [
              "We rely on our infrastructure providers' security practices (including encrypted password storage and database access controls) to protect your data. No system is perfectly secure, and we can't guarantee absolute security, but we take reasonable measures to protect your information.",
            ],
          },
        ],
      },
      {
        id: "childrens-privacy",
        number: "9",
        title: "Children's privacy",
        blocks: [
          {
            type: "p",
            content: [
              "Medbl is not directed at children, and we don't knowingly collect personal information from children under the age required to legally consent to data processing in their jurisdiction. If you believe a child has provided us with personal information, contact us and we'll take appropriate action.",
            ],
          },
        ],
      },
      {
        id: "changes",
        number: "10",
        title: "Changes to this policy",
        blocks: [
          {
            type: "p",
            content: [
              "We may update this Privacy Policy from time to time. Material changes will be reasonably communicated (e.g. a notice on the site). Continued use of Medbl after changes take effect means you accept the updated policy.",
            ],
          },
        ],
      },
      {
        id: "contact",
        number: "11",
        title: "Contact",
        blocks: [
          {
            type: "p",
            content: [
              "Questions about this Privacy Policy or your data? Reach us at ",
              { email: CONTACT_EMAIL },
              ".",
            ],
          },
        ],
      },
    ],
    termsPrompt: "For the rules governing use of Medbl, read our",
    termsLinkLabel: "Terms of Service",
  },
  am: {
    eyebrow: "ህጋዊ ሰነድ",
    title: "የግላዊነት መመሪያ",
    lastUpdated: "መጨረሻ የተሻሻለው፦ ታኅሣሥ 16፣ 2019 ዓ.ም. (December 25, 2026)",
    translationNote:
      "ይህ የአማርኛ ትርጉም ለግንዛቤ እንዲረዳ የቀረበ ነው። በአማርኛውና በእንግሊዝኛው ትርጓሜ መካከል ልዩነት ቢፈጠር የእንግሊዝኛው ቅጂ የበላይነት ይኖረዋል።",
    tocLabel: "ማውጫ",
    intro: [
      "ይህ የግላዊነት መመሪያ መድብል («እኛ») ምን ዓይነት መረጃ እንደሚሰበስብ፣ እንዴት እንደሚጠቀምበት እና እርስዎ ያሉዎትን ምርጫዎች ያብራራል። መድብልን በመጠቀም በዚህ መመሪያ የተገለጹትን አሠራሮች ተቀብለዋል።",
    ],
    sections: [
      {
        id: "information-we-collect",
        number: "1",
        title: "የምንሰበስበው መረጃ",
        blocks: [
          { type: "h3", text: "የመለያ መረጃ" },
          {
            type: "ul",
            items: [
              ["የኢሜይል አድራሻ (መለያ ለመፍጠር የግድ ያስፈልጋል)"],
              [
                "የይለፍ ቃል (በምስጠራና በሃሽ ተጠብቆ ይቀመጣል — የይለፍ ቃልዎን በግልጽ አናየውም ወይም አናስቀምጠውም፤ በGoogle የሚገቡ ከሆነ የGoogle የይለፍ ቃልዎን ጨርሶ አንቀበልም ወይም አናስቀምጥም)",
              ],
              [
                "በGoogle የሚገቡ ከሆነ መለያዎን ለመፍጠርና ለማገናኘት Google የሚያጋራንን መሠረታዊ የመገለጫ መረጃ (ለምሳሌ የኢሜይል አድራሻዎን) እንቀበላለን።",
              ],
            ],
          },
          {
            type: "h3",
            text: "የገጣሚ መገለጫ መረጃ (በፈቃደኝነት ብቻ የሚሞላ)",
          },
          {
            type: "ul",
            items: [
              [
                "የአማርኛ ስም፣ የእንግሊዝኛ ስም፣ የትውልድ ዓመት እና አጭር የሕይወት ታሪክ — እነዚህ የሚሰበሰቡት በመገለጫ (Profile) ገጽዎ ላይ የገጣሚ መረጃዎን ከሞሉ ብቻ ሲሆን፣ ይህም የሚያስፈልገው የራስዎን ግጥሞች ማቅረብ ከፈለጉ ብቻ ነው።",
              ],
            ],
          },
          { type: "h3", text: "የሚያቀርቡት ይዘት" },
          {
            type: "ul",
            items: [
              [
                "ግጥሞች፣ ለሌሎች ገጣሚዎች የሚጠቁሙት የገጣሚ መረጃ፣ የሚያቀርቧቸው ሪፖርቶች እና ተወዳጅ ያደረጓቸው ግጥሞች።",
              ],
            ],
          },
          { type: "h3", text: "በራስ-ሰር የሚሰበሰብ መረጃ" },
          {
            type: "ul",
            items: [
              [
                "መድረኩን ለማስኬድ የሚያስፈልጉ መሠረታዊ ቴክኒካዊ መረጃዎች (ለምሳሌ የመግቢያ ክፍለ-ጊዜ ቶከኖች)፤ እነዚህ ከታች በተዘረዘሩት የመሠረተ ልማት አቅራቢዎቻችን ይያዛሉ። የሶስተኛ ወገን የማስታወቂያ መከታተያዎችን አንጠቀምም እንዲሁም ማንኛውንም መረጃ ለአስተዋዋቂዎች አንሸጥም።",
              ],
              // DRAFT TRANSLATION: review with a native Amharic speaker.
              [
                "የአጠቃቀም ቆጠራ። የግጥም ዕይታዎችንና ማጋራቶችን ማንነትን በማይገልጽ ዕለታዊ ድምር እንቆጥራለን፤ እንዲሁም በአንድ ቀን የትኞቹ የገቡ መለያዎች ንቁ እንደነበሩ እንመዘግባለን። ይህን የምንጠቀመው የመድብልን አጠቃቀም ለመረዳትና የድረ-ገጹን ጤንነት ለመጠበቅ ብቻ ነው። ለዚህ ዓላማ የIP አድራሻ፣ የመሣሪያ አሻራ ወይም የመከታተያ ኩኪ አናስቀምጥም፤ መረጃውንም በድምር መልክ የሚያየው የድረ-ገጹ ባለቤት ብቻ ነው።",
              ],
              [
                "የተቀመጡ ግጥሞች። በተጫነው መተግበሪያ ያለ ኢንተርኔት ለማንበብ የሚያስቀምጧቸው ግጥሞች በመሣሪያዎ ላይ ብቻ ይቀመጣሉ። ያስቀመጧቸውን ግጥሞች ዝርዝር አንይዝም። የተቀመጡ ግጥሞችን ከኢንተርኔት ጋር ሆነው ሲከፍቱ እርማቶችና የተነሱ ግጥሞች በቅጂዎ ላይም እንዲተገበሩ መተግበሪያው የግጥሞቹን ወቅታዊ ቅጂ ከመድብል ይጠይቃል።",
              ],
            ],
          },
        ],
      },
      {
        id: "google-user-data",
        number: "2",
        title: "የGoogle ተጠቃሚ መረጃ",
        blocks: [
          {
            type: "p",
            content: [
              "በGoogle መግባትን ሲመርጡ መድብል ከGoogle በመሠረታዊ openid፣ email እና profile ፈቃዶች (scopes) የሚቀርቡትን የኢሜይል አድራሻዎን፣ ስምዎን እና የመገለጫ ምስል አድራሻ (URL) ብቻ ይቀበላል። ይህን መረጃ መለያዎን ለመፍጠርና ለማረጋገጥ ብቻ እንጠቀምበታለን። በፍጹም አይሸጥም፣ ለማስታወቂያ አይውልም፣ የAI ሞዴሎችን ለማሰልጠን አይውልም፣ እንዲሁም አገልግሎቱን ለማስኬድ እንደሚያስፈልግ ከመሠረተ ልማት አቅራቢዎቻችን — Supabase (ለማረጋገጫና ዳታቤዝ)፣ Vercel (ለድረ-ገጽ ማስተናገጃ) እና Resend (ለኢሜይል መላኪያ) — ውጪ ለማንም አይጋራም። መድብል ከGoogle APIs የሚቀበለውን መረጃ አጠቃቀም የGoogle API Services User Data Policyን፣ Limited Use መስፈርቶችን ጨምሮ፣ ያከብራል። መረጃው መለያዎ እስካለ ድረስ ይቀመጣል፤ በ ",
              { email: CONTACT_EMAIL },
              " በመጠየቅም ሊሰረዝ ይችላል።",
            ],
          },
        ],
      },
      {
        id: "how-we-use-information",
        number: "3",
        title: "መረጃዎን እንዴት እንደምንጠቀምበት",
        blocks: [
          { type: "p", content: ["መረጃዎን ለሚከተሉት ዓላማዎች እንጠቀማለን፦"] },
          {
            type: "ul",
            items: [
              ["መለያዎን ለመፍጠር፣ ለማስተዳደር እና መግቢያዎችዎን ለማረጋገጥ።"],
              [
                "ግጥሞችን እንዲያቀርቡ፣ ይዘቶችን ተወዳጅ እንዲያደርጉ እና የገጣሚ መገለጫዎን እንዲያስተዳድሩ ለማስቻል።",
              ],
              [
                "የቀረቡ ግጥሞችን በአወያይ ግምገማ ለማሳለፍ እና ስለ ሁኔታቸው (ለምሳሌ ተቀባይነት ማግኘቱን፣ ውድቅ መሆኑን ወይም ማስተካከያ እንደሚያስፈልገው) ለማሳወቅ።",
              ],
              [
                "ከመለያ ጋር የተያያዙ ኢሜይሎችን (ለምሳሌ የኢሜይል ወይም የይለፍ ቃል ለውጥ ማረጋገጫዎችን) ለመላክ — እነዚህ በማረጋገጫ አቅራቢያችን በራስ-ሰር ይላካሉ።",
              ],
              [
                "ወደ መለያዎ በተገባ ወይም የይለፍ ቃልዎ በተቀየረ ቁጥር ኢሜይል ለመላክ፤ ይህም እርስዎ ያልፈጸሙትን ነገር እንዲያውቁ ይረዳዎታል። ኢሜይሉ ድርጊቱ የተፈጸመበትን ሰዓት ይይዛል፤ የIP አድራሻዎን ወይም የመሣሪያዎን መረጃ አይይዝም። አልፎ አልፎ ኢሜይሉ ላይደርስ ስለሚችል ብቸኛ ማስጠንቀቂያዎ አድርገው አይመኩበት።",
              ],
              [
                "የመድረኩን ደህንነትና ታማኝነት ለመጠበቅ (ለምሳሌ ሪፖርት የተደረጉ ይዘቶችን ወይም አግባብ ያልሆነ አጠቃቀምን ለማጣራት)።",
              ],
            ],
          },
          {
            type: "p",
            content: [
              "የግል መረጃዎን ለማስታወቂያ አንጠቀምም፤ እንዲሁም መረጃዎን ለሶስተኛ ወገኖች አንሸጥም።",
            ],
          },
        ],
      },
      {
        id: "who-we-share-with",
        number: "4",
        title: "መረጃን ከማን ጋር እንደምናጋራ",
        blocks: [
          {
            type: "p",
            content: [
              "መድብልን ለማስኬድ የሚከተሉትን የሶስተኛ ወገን አገልግሎት አቅራቢዎች እንጠቀማለን። እያንዳንዳቸው መረጃን በእኛ ስም፣ በራሳቸው የደህንነትና የግላዊነት አሠራሮች መሠረት ያስተዳድራሉ፦",
            ],
          },
          {
            type: "ul",
            items: [
              [
                { strong: "Supabase" },
                " — ዳታቤዛችንን ያስተናግዳል፣ ማረጋገጫን (በGoogle መግባትን ጨምሮ) ያከናውናል፣ እንዲሁም የመለያና የይዘት መረጃዎችን ያከማቻል።",
              ],
              [
                { strong: "Vercel" },
                " — የመድብል ድረ-ገጽን ያስተናግዳልና ያቀርባል።",
              ],
              [
                { strong: "Resend" },
                " — ኢሜይሎቻችንን ያደርሳል፤ ለዚህም የኢሜይል አድራሻዎን እና የእያንዳንዱን ኢሜይል ይዘት ይቀበላል።",
              ],
              [
                { strong: "Google" },
                " — በአማራጭነት የሚቀርበውን «በGoogle መግባት» አገልግሎት ያቀርባል። እሱን የሚጠቀሙ ከሆነ Google የማረጋገጫ ጥያቄውን በራሱ የግላዊነት መመሪያ መሠረት ያስተናግዳል።",
              ],
            ],
          },
          {
            type: "p",
            content: [
              "ከሚከተሉት ሁኔታዎች በስተቀር የግል መረጃዎን ለማንኛውም ሌላ ሶስተኛ ወገን አናጋራም፦",
            ],
          },
          {
            type: "ul",
            items: [
              [
                "በሕግ ወይም በሕጋዊ ሂደት ሲጠየቅ፣ ወይም የመድብልን፣ የተጠቃሚዎቻችንን ወይም የሕዝቡን መብት፣ ደህንነት ወይም ንብረት ለመጠበቅ ሲያስፈልግ።",
              ],
              [
                "መድብል በውህደት፣ በግዢ ወይም በንብረት ዝውውር ውስጥ ቢሳተፍ፤ በዚህም ጊዜ ለተጠቃሚዎች ለማሳወቅ ተገቢውን ጥረት እናደርጋለን።",
              ],
            ],
          },
        ],
      },
      {
        id: "public-information",
        number: "5",
        title: "ለሕዝብ የሚታይ መረጃ",
        blocks: [
          {
            type: "p",
            content: [
              "አቅርበው የጸደቁ ይዘቶች (ግጥሞች፣ እና ገጣሚ ከሆኑ በፈቃደኝነት የሞሉት የገጣሚ መገለጫ መረጃ) በመድረኩ ላይ ለሕዝብ በግልጽ ይታያሉ — ይህም የሕዝብ የግጥም መዝገብ ተፈጥሮ ነው። የመለያዎ የኢሜይል አድራሻ ግን በፍጹም ለሕዝብ አይታይም።",
            ],
          },
        ],
      },
      {
        id: "your-choices-and-rights",
        number: "6",
        title: "ምርጫዎችዎ እና መብቶችዎ",
        blocks: [
          {
            type: "ul",
            items: [
              [
                { strong: "መዳረሻ እና ማስተካከያ፦" },
                " የገጣሚ መገለጫ መረጃዎችዎን፣ ኢሜይልዎን እና የይለፍ ቃልዎን በማንኛውም ጊዜ ከመገለጫ (Profile) ገጽዎ ማየትና ማዘመን ይችላሉ።",
              ],
              [
                { strong: "መሰረዝ፦" },
                " መለያዎ እና ተያያዥ የግል መረጃዎችዎ እንዲሰረዙ በ ",
                { email: CONTACT_EMAIL },
                " በማግኘት መጠየቅ ይችላሉ። ለሕዝብ ታትመው ለእርስዎ (ወይም ለሚወክሉት ገጣሚ) የተመደቡ ግጥሞችን ማስወገድ ታሪካዊ ወይም ባህላዊ መዝገቡን የሚያዛባ ከሆነ ተጠብቀው ሊቆዩ እንደሚችሉ ልብ ይበሉ፤ እንደ ሁኔታው ተገቢውን መፍትሔ በቅን ልቦና ከእርስዎ ጋር እንሠራለን።",
              ],
              [
                { strong: "ተወዳጆች፦" },
                " ማንኛውንም ግጥም በማንኛውም ጊዜ ከተወዳጆች ዝርዝርዎ ማውጣት ይችላሉ፤ ይህ መረጃ ለመለያዎ ብቻ የተወሰነ (የግል) ነው።",
              ],
            ],
          },
        ],
      },
      {
        id: "data-retention",
        number: "7",
        title: "መረጃን የማቆየት ጊዜ",
        blocks: [
          {
            type: "p",
            content: [
              "የመለያና የይዘት መረጃዎችን መለያዎ ንቁ እስከሆነ ድረስ ወይም የመድረኩን አገልግሎቶች ለመስጠት እስካስፈለገ ድረስ እናቆያለን። መለያዎን ካጠፉ ከላይ በተገለጸው መሠረት ለሕጋዊ፣ ለደህንነት ወይም ለተገቢ የመዝገብ ምክንያቶች ማቆየት ካላስፈለገ በስተቀር የግል የመለያ መረጃዎችዎን በተገቢ ጊዜ ውስጥ እናስወግዳለን።",
            ],
          },
          {
            // DRAFT TRANSLATION: review with a native Amharic speaker.
            type: "p",
            content: [
              "አንድ ግጥም ከመድብል ሲወገድ አወያዮች እስከ 30 ቀን ድረስ ሊመልሱት ይችላሉ። ከዚያ በኋላ ጽሑፉ ከመረጃ ቋታችን ይጠፋል፤ የቆዩ መጠባበቂያ ቅጂዎችም በራሳቸው ጊዜ ያበቃሉ። ያው ግጥም እንደገና ከቀረበ አወያዮች እንዲያውቁ፣ ሊነበብ የማይችል የቁጥር አሻራ እናቆያለን። ግጥሙ ከወደዷቸው ግጥሞች ውስጥ ከነበረ ርዕሱንና የገጣሚውን ስም የያዘ ማስታወሻ እስኪያጠፉት ድረስ ይቆያል። ግጥሙን ያቀረቡት እርስዎ ከሆኑ የእርስዎ ቅጂ ካቀረቧቸው ግጥሞች ጋር ይቆያል።",
            ],
          },
        ],
      },
      {
        id: "security",
        number: "8",
        title: "ደህንነት",
        blocks: [
          {
            type: "p",
            content: [
              "መረጃዎን ለመጠበቅ በመሠረተ ልማት አቅራቢዎቻችን የደህንነት አሠራሮች (ምስጢራዊ የይለፍ ቃል ማከማቻና የዳታቤዝ መዳረሻ ቁጥጥሮችን ጨምሮ) እንተማመናለን። ማንኛውም ሥርዓት ፍጹም ደህንነቱ የተጠበቀ ስላልሆነ ሙሉ በሙሉ ዋስትና መስጠት ባንችልም፣ መረጃዎን ለመጠበቅ ተገቢ እርምጃዎችን እንወስዳለን።",
            ],
          },
        ],
      },
      {
        id: "childrens-privacy",
        number: "9",
        title: "የሕፃናት ግላዊነት",
        blocks: [
          {
            type: "p",
            content: [
              "መድብል ለሕፃናት የተዘጋጀ አይደለም፤ እንዲሁም በሚኖሩበት ሀገር ወይም ግዛት ሕግ መሠረት መረጃ እንዲስተናገድ በሕጋዊ መንገድ ስምምነት ከሚፈቅደው ዕድሜ በታች ከሆኑ ሕፃናት የግል መረጃን አውቀን አንሰበስብም። አንድ ሕፃን የግል መረጃ እንደሰጠን ካመኑ እባክዎ ያግኙንና ተገቢውን እርምጃ እንወስዳለን።",
            ],
          },
        ],
      },
      {
        id: "changes",
        number: "10",
        title: "በዚህ መመሪያ ላይ የሚደረጉ ለውጦች",
        blocks: [
          {
            type: "p",
            content: [
              "ይህን የግላዊነት መመሪያ ከጊዜ ወደ ጊዜ ልናሻሽለው እንችላለን። መሠረታዊ ለውጦች በተገቢ መንገድ ይገለጻሉ (ለምሳሌ በድረ-ገጹ ላይ ማስታወቂያ በማውጣት)። ለውጦቹ ተግባራዊ ከሆኑ በኋላ መድብልን መጠቀምዎን መቀጠልዎ የተሻሻለውን መመሪያ እንደተቀበሉ ያመለክታል።",
            ],
          },
        ],
      },
      {
        id: "contact",
        number: "11",
        title: "እውቂያ",
        blocks: [
          {
            type: "p",
            content: [
              "ስለዚህ የግላዊነት መመሪያ ወይም ስለ መረጃዎ ጥያቄ ካለዎት በ ",
              { email: CONTACT_EMAIL },
              " ያግኙን።",
            ],
          },
        ],
      },
    ],
    termsPrompt: "መድብልን የመጠቀም ደንቦችን ለማወቅ እባክዎ የሚከተለውን ያንብቡ፦",
    termsLinkLabel: "የአገልግሎት ውሎች",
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
    return (
      <a
        key={index}
        href={`mailto:${segment.email}`}
        className="text-primary underline underline-offset-4 break-all hover:opacity-80"
      >
        {segment.email}
      </a>
    );
  });
}

export function PrivacyContent() {
  const activeLocale = useLocale();
  const locale: PrivacyLocale = activeLocale === "en" ? "en" : "am";
  const doc = PRIVACY_CONTENT[locale];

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
            {section.blocks.map((block, index) => {
              if (block.type === "h3") {
                return (
                  <h3
                    key={index}
                    className="pt-2 text-xl font-semibold text-foreground"
                  >
                    {block.text}
                  </h3>
                );
              }
              if (block.type === "p") {
                return <p key={index}>{renderSegments(block.content)}</p>;
              }
              return (
                <ul
                  key={index}
                  className="list-disc space-y-2.5 pl-6 marker:text-muted-foreground"
                >
                  {block.items.map((item, itemIndex) => (
                    <li key={itemIndex}>{renderSegments(item)}</li>
                  ))}
                </ul>
              );
            })}
          </section>
        ))}
      </div>

      <footer className="mt-14 border-t border-border/70 pt-6 text-sm text-muted-foreground">
        {doc.termsPrompt}{" "}
        <Link
          href="/terms"
          className="font-medium text-primary underline underline-offset-4 hover:opacity-80"
        >
          {doc.termsLinkLabel}
        </Link>
        {locale === "am" ? "።" : "."}
      </footer>
    </article>
  );
}
