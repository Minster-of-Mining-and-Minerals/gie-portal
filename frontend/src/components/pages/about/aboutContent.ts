import type { Locale } from "@/lib/gie-sections";

type T = Record<Locale, string>;

/** Fixed facts from the Institute's own presentations (2022). */
export const ABOUT_FIGURES: { value: string; label: T }[] = [
    { value: "1968", label: { en: "geological survey work began", am: "የጂኦሎጂ ቅኝት ሥራ የተጀመረበት" } },
    { value: "≈160", label: { en: "geoscience professionals (2022)", am: "የጂኦሳይንስ ባለሙያዎች (2022)" } },
    { value: "3", label: { en: "executive offices", am: "ሥራ አስፈጻሚ ጽሕፈት ቤቶች" } },
    { value: "11", label: { en: "research and laboratory desks", am: "የምርምርና የላቦራቶሪ ዴስኮች" } },
];

export const ABOUT_HISTORY: { year: string; name: T; text: T }[] = [
    {
        year: "1968",
        name: { en: "Geological Survey department", am: "የጂኦሎጂ ቅኝት መምሪያ" },
        text: { en: "Part of the Ministry of Mines, Water and Energy.", am: "በማዕድን፣ ውሃና ኢነርጂ ሚኒስቴር ሥር።" },
    },
    {
        year: "1982",
        name: { en: "EIGS", am: "EIGS" },
        text: {
            en: "Became the autonomous Ethiopian Institute of Geological Surveys.",
            am: "ራሱን የቻለ የኢትዮጵያ የጂኦሎጂ ቅኝት ኢንስቲትዩት ሆነ።",
        },
    },
    {
        year: "2000",
        name: { en: "GSE", am: "GSE" },
        text: { en: "Reorganized as the Geological Survey of Ethiopia.", am: "የኢትዮጵያ ጂኦሎጂካል ሰርቬይ ሆኖ እንደገና ተደራጀ።" },
    },
    {
        year: "2022",
        name: { en: "GIE", am: "GIE" },
        text: {
            en: "Geological Institute of Ethiopia, under Proclamation 1263/2021 and Regulation 501/2022.",
            am: "በአዋጅ ቁጥር 1263/2021 እና በደንብ ቁጥር 501/2022 የኢትዮጵያ ጂኦሎጂ ኢንስቲትዩት ሆነ።",
        },
    },
];

export const ABOUT_TEXT: Record<
    Locale,
    { title: string; tagline: string; home: string; who: string; history: string; imageAlt: string; leadershipLead: string; leadership: string; org: string; mvv: string; mission: string; vision: string; values: string }
> = {
    en: {
        title: "About GIE",
        tagline: "The national institution for Ethiopia's geology, since 1968.",
        home: "Home",
        who: "Who we are",
        history: "Our history",
        imageAlt: "Map of Ethiopia",
        leadershipLead: "Institute",
        leadership: "Leadership",
        org: "Geological Institute of Ethiopia",
        mvv: "Mission, vision and values",
        mission: "Our mission",
        vision: "Our vision",
        values: "Our values",
    },
    am: {
        title: "ስለ ኢንስቲትዩቱ",
        tagline: "ከ1968 ጀምሮ የኢትዮጵያ የጂኦሎጂ ብሔራዊ ተቋም።",
        home: "መነሻ",
        who: "እኛ ማን ነን",
        history: "ታሪካችን",
        imageAlt: "የኢትዮጵያ ካርታ",
        leadershipLead: "የኢንስቲትዩቱ",
        leadership: "አመራር",
        org: "የኢትዮጵያ ጂኦሎጂ ኢንስቲትዩት",
        mvv: "ተልዕኮ፣ ራዕይና እሴቶች",
        mission: "ተልዕኳችን",
        vision: "ራዕያችን",
        values: "እሴቶቻችን",
    },
};
