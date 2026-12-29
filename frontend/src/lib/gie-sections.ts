/**
 * Content for the GIE navbar sections: Services, Products and Geological Research.
 *
 * Each section is rendered by components/pages/gie-section/SectionPage.tsx at /<base>/<slug>.
 * The navbar itself comes from the `routes` table (see backend migration
 * 20261221130000-restructure-gie-navbar.js); keep the paths there in step with the slugs here.
 *
 * Titles and summaries are bilingual. Body text (intro, highlights) is English placeholder copy
 * until GIE supplies final content; it is shown as-is on the Amharic site.
 */

export type Locale = "en" | "am";
type Text = Record<Locale, string>;

export type SectionImage = { src: string; alt: string };
export type SectionIcon = "flask" | "gem" | "wrench" | "drill" | "chart" | "droplet" | "map" | "wave" | "file" | "flame" | "alert" | "users";

/**
 * Optional richer blocks for a page. When a page has `details`, SectionPage shows them
 * (and drops the generic "Contact the Institute" link); pages without it keep the plain layout.
 * Every block is optional; only real, sourced content belongs here.
 */
export type SectionDetails = {
  /** Image beside the introduction. With it, "What we offer" shows as cards under the intro text. */
  introFigure?: SectionImage & { caption?: string };
  /** Figure cards under the intro, e.g. "95,000+ m drilled". */
  stats?: { value: string; label: string }[];
  /** Chip list under the intro, e.g. the sample types a laboratory accepts. */
  chips?: { title: string; items: string[] };
  /** Photos in a row that scrolls sideways. */
  gallery?: SectionImage[];
  /** Card grid, e.g. laboratory desks. */
  cards?: { title: string; items: { title: string; text: string; icon: SectionIcon }[] };
  /** Data table, e.g. projects or equipment. The first column names the row. */
  table?: { title: string; intro?: string; columns: string[]; rows: string[][] };
  /** Numbered list in a cream panel, e.g. what a request letter must include. */
  checklist?: { title: string; intro?: string; items: string[] };
  /** Contact box shown next to the checklist. Only for pages with real contact details. */
  contact?: { title: string; items: { label: string; value: string; href?: string; icon: "phone" | "mail" | "pin" }[] };
  /** Ticked list in a cream panel beside an image, e.g. who uses the service. */
  sideList?: { title: string; items: string[]; image?: SectionImage };
  /** Steps in order, left to right, e.g. map series from the national scale to detailed sheets. */
  steps?: { title: string; intro?: string; items: { label: string; entries: { title: string; text: string }[] }[] };
  /** Wide photo with a white card listing items over it. */
  callout?: { title: string; image: SectionImage; items: { title: string; text: string; icon: SectionIcon }[] };
  /** A row of short labels with gold rules, e.g. who uses the data. */
  audience?: { title: string; items: string[] };
  /** Photo band at the top: the introduction and the figures are shown on this photo. */
  band?: { image: SectionImage };
  /** Department cards, each with an icon and a ticked list of its services. */
  departments?: { title: string; intro?: string; items: { title: string; icon: SectionIcon; items: string[] }[] };
  /** Cream strip with an icon, a heading, a short line and tags, e.g. training. */
  strip?: { title: string; text?: string; icon: SectionIcon; items: string[] };
  /** Links to related pages on this site, at the end of the page. */
  links?: { title: string; items: { title: string; text?: string; href: string }[] };
};

/** Icons for research department pages. */
export type ResearchIcon =
  | "gem" | "factory" | "leaf" | "building" | "zap" | "map" | "flask" | "wave" | "drill" | "file" | "flame" | "alert" | "mountain"
  | "gravity" | "plane" | "database" | "pin" | "chart" | "search" | "brick" | "trend";

/**
 * Layout for a Geological Research department page (design "Zoom from region to target"):
 * intro with an "At a glance" box, a dark band of stages that zoom in on a target,
 * cards of what the department works on, how it works, and links to related pages.
 * Every block is optional; only sourced content belongs here.
 */
export type ResearchDetails = {
  introTitle: string;
  /** "Part of the … Executive Office, with …", shown under the intro. */
  office?: { name: string; with: string[] };
  glance?: { title: string; items: { label: string; value: string }[] };
  stages?: {
    title: string;
    intro?: string;
    /** Line under the intro naming the executive office, e.g. "Part of the …". */
    office?: { name: string; with: string[] };
    items: { title: string; scale: string; text: string }[];
  };
  /**
   * A map beside the introduction, with a magnifier and a box of facts about the map
   * (design "Gravity map with a magnifier"). With it, the intro sits next to the map and `glance` is not used.
   */
  mapFeature?: {
    image: SectionImage & { width: number; height: number };
    caption: string;
    office?: { name: string; with: string[] };
    facts?: { title: string; items: { label: string; value: string }[] };
  };
  groups?: { title: string; intro?: string; items: { title: string; text: string; icon: ResearchIcon; color: string }[] };
  /** With `note` on the items, the methods show as cards with the note (e.g. the result) at the bottom. */
  /** cards: show as cards (also when any item has a note); otherwise icon rows. */
  methods?: { title: string; intro?: string; cards?: boolean; items: { title: string; text: string; icon: ResearchIcon; note?: string }[] };
  /** Map sheets on a grid (row 0 at the top), coloured by status; interactive. */
  sheets?: {
    title: string;
    intro: string;
    note: string;
    playLabel: string;
    columns: number;
    rows: number;
    statuses: { key: string; label: string; color: string; animate: number | null }[];
    items: { row: number; col: number; name: string; status: string }[];
  };
  /** Hazards as a short list, shown with the test lists in one row. */
  hazards?: { title: string; items: { title: string; text: string; icon: ResearchIcon }[] };
  /** Tests done with other desks, as chips. */
  tests?: { title: string; text: string; icon: ResearchIcon; items: string[] }[];
  /** Events on a line of years, e.g. airborne surveys; items can be picked out by category. */
  timeline?: {
    title: string;
    intro?: string;
    note?: string;
    categories: { name: string; color: string }[];
    items: { name: string; year: number; category: string }[];
  };
  /** Steps in order on a dashed track, with a sample bag moving along it (design "From the field to the map"). */
  process?: { title: string; intro?: string; items: { title: string; text: string; icon: ResearchIcon }[] };
  /** A map image with a numbered list of the areas on it. */
  coverage?: {
    title: string;
    intro?: string;
    image: SectionImage & { width: number; height: number };
    caption: string;
    items: { n: number; title: string; region: string; color: string }[];
  };
  /** Sample types as chips and laboratory methods as tiles. */
  lab?: { samplesTitle: string; samples: string[]; methodsTitle: string; methods: { code: string; name: string }[] };
  links?: { title: string; items: { title: string; text: string; href: string; icon: ResearchIcon }[] };
};

export type SectionPageContent = {
  slug: string;
  /** URL of the photo uploaded for the page title, if any. */
  headerImage?: string;
  title: Text;
  summary: Text;
  intro: string[];
  highlightsTitle: string;
  highlights: { title: string; text: string }[];
  details?: SectionDetails;
  /** Research department layout; when set it replaces the generic body. */
  research?: ResearchDetails;
};

export type SectionTab = { label: Text; href: string };

export type Section = {
  key: "services" | "products" | "research";
  base: string;
  title: Text;
  description: Text;
  /** Extra tabs shown before the pages, e.g. the existing /services overview. */
  leadingTabs?: SectionTab[];
  pages: SectionPageContent[];
};

export const GIE_SECTIONS: Record<Section["key"], Section> = {
  services: {
    key: "services",
    base: "/services",
    title: { en: "Services", am: "አገልግሎቶች" },
    description: {
      en: "Specialist geoscience services for government, investors and researchers",
      am: "ለመንግሥት፣ ለባለሀብቶችና ለተመራማሪዎች የሚሰጡ የጂኦሳይንስ አገልግሎቶች",
    },
    pages: [
      {
        slug: "drilling",
        title: { en: "Drilling", am: "ቁፋሮ" },
        summary: {
          en: "Exploration, groundwater and geotechnical drilling with modern rigs and experienced crews.",
          am: "በዘመናዊ መሣሪያዎችና ልምድ ባላቸው ባለሙያዎች የሚከናወን የፍለጋ፣ የከርሰ ምድር ውሃና የጂኦቴክኒክ ቁፋሮ።",
        },
        // Source: GIE "Drilling Engineering Service" brochure.
        intro: [
          "The Drilling Engineering Service delivers mineral exploration drilling and geotechnical testing across Ethiopia. Backed by senior professionals and technicians, the team has drilled for water, mineral exploration and geothermal projects since the Institute was established.",
          "Work has covered coring for mineral exploration and geotechnical studies for dams, foundations and irrigation, for government, non-governmental organizations and private companies.",
        ],
        highlightsTitle: "What we offer",
        highlights: [
          { title: "Core drilling", text: "High-recovery subsurface sampling for mineral exploration and geotechnical investigation." },
          { title: "Geotechnical testing", text: "Core orientation, standard penetration tests (SPT) and piezometer installation." },
          { title: "Permeability analysis", text: "Packer tests that evaluate the hydraulic conductivity of rock." },
          { title: "Soil investigation and technical assistance", text: "Soil investigation on site and technical support for your study." },
        ],
        details: {
          stats: [
            { value: "95,000+ m", label: "drilled for exploration projects" },
            { value: "200+", label: "boreholes for gold exploration" },
            { value: "25,000+ m", label: "cumulative depth of the gold boreholes" },
            { value: "PQ to NQ", label: "core sizes, single to triple tube" },
          ],
          gallery: [
            { src: "/services/drilling/rig-hillside.jpg", alt: "GIE drilling rig at a hillside exploration site" },
            { src: "/services/drilling/crew.jpg", alt: "Drilling crew working on a rig" },
            { src: "/services/drilling/core-boxes.jpg", alt: "Drill core laid out in wooden core boxes" },
            { src: "/services/drilling/truck-rig.jpg", alt: "GIE truck-mounted drilling rig" },
            { src: "/services/drilling/rig-site.jpg", alt: "Drillers handling rods at a rig" },
            { src: "/services/drilling/core-logging.jpg", alt: "Geologists logging core in the field" },
          ],
          table: {
            title: "Major drilling activities",
            intro: "For gold exploration alone, more than 200 boreholes with a cumulative depth of at least 25,000 metres. Selected projects:",
            columns: ["Project", "Work", "Owner or funder"],
            rows: [
              ["Legadanbi Gold project", "Gold exploration", "—"],
              ["Dul Gold Exploration", "Gold exploration", "Gold Star company"],
              ["Tulu-Kapi", "Gold exploration", "Gold Prospect Mining Company"],
              ["Dugi-Manbuk", "Exploration", "Ethio-Norway and UNDP projects"],
            ],
          },
          checklist: {
            title: "Requesting the service",
            intro: "Your letter of requisition should include:",
            items: [
              "Location of the drill site and its distance from Addis Ababa",
              "Accessibility of the site",
              "Distance from the water source to the boreholes",
              "Number of boreholes",
              "Total depth",
              "Maximum depth",
              "Distance between boreholes or between sites",
            ],
          },
          contact: {
            title: "Contact",
            items: [
              { label: "Tel.", value: "0913 033 156", href: "tel:+251913033156", icon: "phone" },
              { label: "P.O. Box", value: "2302", icon: "mail" },
              { label: "Office", value: "Geological Institute of Ethiopia, Addis Ababa", icon: "pin" },
            ],
          },
        },
      },
      {
        slug: "laboratory",
        title: { en: "Laboratory", am: "ላቦራቶሪ" },
        summary: {
          en: "Rock, mineral, soil and water analysis with reliable, documented results.",
          am: "አስተማማኝና በሰነድ የተደገፈ ውጤት ያለው የአለት፣ የማዕድን፣ የአፈርና የውሃ ትንተና።",
        },
        // Source: "Overview GIE" and "Presentation-Directorate" PDFs (Geoscience Laboratory Executive Office).
        // Which desk runs each instrument is inferred; confirm with the laboratory.
        intro: [
          "The Geoscience Laboratory analyses samples collected by the Institute's own field programmes and by outside customers.",
          "It works through three desks: a geochemical laboratory, a physical and mineralogical laboratory, and a scientific equipment maintenance unit that keeps the instruments reliable.",
        ],
        highlightsTitle: "What we offer",
        highlights: [
          { title: "Geochemical analysis", text: "Major and trace elements in rock, soil, sediment and water, with AAS and XRF." },
          { title: "Mineralogy and petrography", text: "XRD mineral identification, thin sections and ore microscopy." },
          { title: "Geotechnical testing", text: "Compressive and shear strength, cone penetration and consolidation tests." },
          { title: "Coal testing", text: "Calorific value with a bomb calorimeter." },
        ],
        details: {
          chips: { title: "Samples we analyse", items: ["Sediment", "Soil", "Rock", "Water", "Coal"] },
          cards: {
            title: "Laboratory desks",
            items: [
              { title: "Geochemical Laboratory", text: "Chemical analysis of rock, soil, sediment, water and coal.", icon: "flask" },
              { title: "Physical & Mineralogical Laboratory", text: "Mineral identification, petrography and the physical properties of rock and soil.", icon: "gem" },
              { title: "Scientific Equipment Maintenance", text: "Keeps laboratory and field instruments calibrated and in working order.", icon: "wrench" },
            ],
          },
          table: {
            title: "Equipment",
            columns: ["Instrument", "Desk", "Used for"],
            rows: [
              ["Atomic Absorption Spectrometer (AAS)", "Geochemical", "Major and trace element analysis"],
              ["X-ray Fluorescence (XRF)", "Geochemical", "Elemental composition of rocks and soils"],
              ["Bomb calorimeter", "Geochemical", "Calorific value of coal"],
              ["X-ray Diffraction (XRD)", "Physical & Mineralogical", "Mineral and clay identification"],
              ["Optical and ore microscopes", "Physical & Mineralogical", "Petrography and ore mineralogy"],
              ["Thin-section machines", "Physical & Mineralogical", "Preparing rock thin sections"],
              ["Compressive and shear strength testers", "Physical & Mineralogical", "Strength of rock and soil"],
              ["Cone penetrometer", "Physical & Mineralogical", "Soil penetration resistance"],
              ["Consolidation test machines", "Physical & Mineralogical", "Soil settlement under load"],
            ],
          },
          sideList: {
            title: "Who uses the laboratory",
            image: { src: "/services/laboratory/mineral-samples.jpg", alt: "Mineral specimens" },
            items: [
              "GIE mapping, exploration and geothermal teams",
              "Mining and exploration companies",
              "Consultants and contractors",
              "Universities and researchers",
              "Government bodies and projects",
            ],
          },
        },
      },
      {
        slug: "geoscience-data",
        title: { en: "Geoscience Data", am: "የጂኦሳይንስ መረጃ" },
        summary: {
          en: "Access to the national archive of geological, geophysical and geochemical data.",
          am: "የጂኦሎጂ፣ የጂኦፊዚክስና የጂኦኬሚስትሪ መረጃዎችን የያዘውን ብሔራዊ የመረጃ ማዕከል ተደራሽ ማድረግ።",
        },
        intro: [
          "The Institute manages Ethiopia's national geoscience data: the results of decades of mapping, exploration and research since 1968.",
          "The Geoscience Information desk (GIS and remote sensing) acquires, organizes, archives and shares this digital and analogue data with investors, researchers, planners and the public.",
        ],
        highlightsTitle: "What we offer",
        highlights: [
          { title: "Digital data", text: "Geological, geophysical and geochemical datasets in GIS formats." },
          { title: "Data requests", text: "Custom data packages for specific areas or commodities." },
          { title: "Archive and library", text: "Access to historical reports, maps and records." },
          { title: "Data standards", text: "Guidance on submitting exploration data to the national archive." },
        ],
        // Sources: Overview GIE and Presentation-Directorate PDFs (map coverage as of 2022).
        details: {
          introFigure: {
            src: "/services/geoscience-data/terrain-map.png",
            alt: "Colour terrain map of Ethiopia",
            caption: "Ethiopia, the area the national map series covers",
          },
          steps: {
            title: "From the national map to detailed sheets",
            intro: "The map series at each scale, from the whole country on one sheet to detailed areas.",
            items: [
              { label: "1:2,000,000", entries: [{ title: "Geological Map of Ethiopia", text: "Whole country; 1st ed. 1973, 2nd ed. 1996" }] },
              { label: "1:500,000", entries: [{ title: "Gravity map", text: "Whole country" }] },
              {
                label: "1:250,000",
                entries: [
                  { title: "Geological and hydrogeological sheets", text: "100% of the country" },
                  { title: "Engineering geology and geohazard sheets", text: "Over 60% of the country" },
                ],
              },
              { label: "1:100,000 and 1:50,000", entries: [{ title: "Detailed geological sheets", text: "Selected areas" }] },
            ],
          },
          callout: {
            title: "Beyond the maps",
            image: { src: "/services/geoscience-data/canyon-field.jpg", alt: "Field vehicle in a rocky canyon" },
            items: [
              { title: "Airborne geophysical data", text: "covering 30% of the country", icon: "wave" },
              { title: "Geochemical data", text: "in GIS formats", icon: "flask" },
              { title: "Project reports", text: "from mapping and exploration since 1968", icon: "file" },
            ],
          },
          audience: {
            title: "Who uses the data",
            items: [
              "Investors and exploration companies",
              "Researchers and universities",
              "Planners and engineers",
              "Government bodies",
              "The public",
            ],
          },
        },
      },
      {
        slug: "consultancy",
        title: { en: "Consultancy", am: "የማማከር አገልግሎት" },
        summary: {
          en: "Expert geoscience advice for projects, planning and investment decisions.",
          am: "ለፕሮጀክቶች፣ ለዕቅድና ለኢንቨስትመንት ውሳኔዎች የባለሙያ የጂኦሳይንስ ምክር።",
        },
        intro: [
          "The same geologists, geophysicists, geochemists and engineers who map and explore the country work on projects for government, investors and development partners.",
          "The Institute carries out studies, research, consultancy and training, as set out in Proclamation 1263/2021.",
        ],
        highlightsTitle: "What we offer",
        highlights: [],
        details: {
          band: {
            image: { src: "/services/consultancy/volcanic-field.jpg", alt: "Lava field glowing at night in a volcanic area" },
          },
          stats: [
            { value: "≈160", label: "geoscience professionals (2022)" },
            { value: "54+", label: "years of survey experience (2022)" },
            { value: "11", label: "research and laboratory desks" },
          ],
          departments: {
            title: "Services by department",
            intro: "Each study is led by the department that does this work for the Institute's own programmes.",
            items: [
              { title: "Geological Mapping", icon: "map", items: ["Geological mapping at 1:250,000, 1:100,000, 1:50,000 and more detailed scales", "GIS and remote sensing"] },
              { title: "Mineral Exploration", icon: "gem", items: ["Target generation", "Prospect evaluation", "Exploration programme design"] },
              { title: "Geophysics", icon: "wave", items: ["Gravity surveys", "Magnetic surveys", "Electrical surveys"] },
              { title: "Geochemistry", icon: "flask", items: ["Regional and detailed geochemical sampling", "Interpretation of the results"] },
              { title: "Geothermal Resource", icon: "flame", items: ["Surface investigation", "Well testing", "Feasibility support"] },
              { title: "Engineering Geology & Geohazards", icon: "alert", items: ["Site investigation for dams, foundations and irrigation schemes", "Landslide and earthquake studies", "Volcanic hazard studies"] },
            ],
          },
          strip: { title: "Training", text: "For professionals and students", icon: "users", items: ["Field geology", "GIS", "Laboratory methods"] },
          links: {
            title: "Also from the Institute",
            items: [
              { title: "Drilling", text: "Exploration, groundwater and geotechnical drilling.", href: "/services/drilling" },
              { title: "Laboratory", text: "Rock, mineral, soil and water analysis.", href: "/services/laboratory" },
            ],
          },
        },
      },
    ],
  },

  products: {
    key: "products",
    base: "/products",
    title: { en: "Products", am: "ምርቶች" },
    description: {
      en: "Maps, publications and reports produced by the Institute",
      am: "በኢንስቲትዩቱ የተዘጋጁ ካርታዎች፣ ህትመቶችና ሪፖርቶች",
    },
    pages: [
      {
        slug: "publications",
        title: { en: "Publications", am: "ህትመቶች" },
        summary: {
          en: "Bulletins, memoirs and scientific papers on the geology of Ethiopia.",
          am: "ስለ ኢትዮጵያ ጂኦሎጂ የተዘጋጁ ቡለቲኖች፣ መጣጥፎችና ሳይንሳዊ ጽሑፎች።",
        },
        intro: [
          "The Institute publishes the results of its research so they can be used and built on by others.",
          "Publications can be consulted at the Institute's library or requested from the geoscience data centre.",
        ],
        highlightsTitle: "Available publications",
        highlights: [
          { title: "Bulletins", text: "Regular publications summarising recent geological work." },
          { title: "Memoirs", text: "Detailed accounts of the geology of mapped areas." },
          { title: "Scientific papers", text: "Peer-reviewed articles by Institute staff." },
          { title: "Explanatory notes", text: "Notes that accompany published geological map sheets." },
        ],
      },
      {
        slug: "geological-maps",
        title: { en: "Geological Maps", am: "የጂኦሎጂ ካርታዎች" },
        summary: {
          en: "Geological, geophysical and thematic maps at national and regional scales.",
          am: "በሀገር አቀፍና በክልል ደረጃ የተዘጋጁ የጂኦሎጂ፣ የጂኦፊዚክስና ጭብጥ ተኮር ካርታዎች።",
        },
        intro: [
          "Geological maps are the foundation of the Institute's work, showing the rocks, structures and resources of Ethiopia.",
          "Maps are available in print and digital form for use in exploration, planning and education.",
        ],
        highlightsTitle: "Available maps",
        highlights: [
          { title: "National geological map", text: "An overview of the geology of the whole country." },
          { title: "Map sheets", text: "Regional geological map sheets with explanatory notes." },
          { title: "Geophysical maps", text: "Magnetic, gravity and radiometric maps." },
          { title: "Thematic maps", text: "Mineral occurrence, hydrogeological and geohazard maps." },
        ],
      },
      {
        slug: "reports",
        title: { en: "Reports", am: "ሪፖርቶች" },
        summary: {
          en: "Exploration, assessment and technical reports from Institute projects.",
          am: "ከኢንስቲትዩቱ ፕሮጀክቶች የተገኙ የፍለጋ፣ የግምገማና የቴክኒክ ሪፖርቶች።",
        },
        intro: [
          "Every Institute project produces a technical report recording its methods, data and findings.",
          "Reports are held in the national geoscience archive and can be requested for research and investment purposes.",
        ],
        highlightsTitle: "Types of reports",
        highlights: [
          { title: "Exploration reports", text: "Results of mineral exploration projects." },
          { title: "Resource assessments", text: "Evaluations of mineral, groundwater and geothermal resources." },
          { title: "Technical reports", text: "Engineering geology and geohazard investigations." },
          { title: "Annual reports", text: "Summaries of the Institute's yearly activities." },
        ],
      },
    ],
  },

  research: {
    key: "research",
    base: "/research",
    title: { en: "Geological Research", am: "የጂኦሎጂ ምርምር" },
    description: {
      en: "The Institute's core research departments",
      am: "የኢንስቲትዩቱ ዋና የምርምር ዘርፎች",
    },
    pages: [
      {
        slug: "mineral-exploration",
        title: { en: "Mineral Exploration", am: "የማዕድን ፍለጋ" },
        summary: {
          en: "Finding and evaluating Ethiopia's metallic and non-metallic minerals, coal and oil shale.",
          am: "የኢትዮጵያን ብረት ነክና ብረት ነክ ያልሆኑ ማዕድናት፣ የድንጋይ ከሰልና የዘይት ሼል ማፈላለግና መገምገም።",
        },
        // Source: Overview GIE (2022) and the 2023 org chart (Mineral Exploration Research desk), GSE profile
        // (reconnaissance, follow-up and detailed exploration), mineral potential slide.
        intro: [
          "The Mineral Exploration Research desk finds and evaluates the country's mineral deposits. It delineates prospective and target areas for metallic and non-metallic minerals, coal and oil shale, so that government and investors know where deposits lie and how promising they are.",
          "Work moves from reconnaissance to follow-up and detailed exploration, at scales from 1:50,000 down to 1:2,000, combining geological, geochemical and geophysical methods with drilling.",
        ],
        highlightsTitle: "What we look for",
        highlights: [
          { title: "Metallic minerals", text: "Gold, base metals, nickel, chromium, tantalum, iron and platinum." },
          { title: "Industrial minerals", text: "Raw materials for cement, glass, ceramics and refractories." },
          { title: "Agro-minerals", text: "Potash, phosphate, sulphur and other rocks for soil fertility." },
          { title: "Construction minerals", text: "Aggregates, sand and dimension stones." },
          { title: "Gemstones", text: "Emerald, peridot, opal, aquamarine and sapphire." },
          { title: "Energy minerals", text: "Coal and oil shale, and minerals for batteries." },
        ],
        research: {
          introTitle: "What the desk does",
          glance: {
            title: "At a glance",
            items: [
              { label: "Executive office", value: "Mineral Resource Research" },
              { label: "Scale of work", value: "1:50,000 to 1:2,000" },
              { label: "Methods", value: "Geology, geochemistry, geophysics and drilling" },
              { label: "Commodities", value: "Metallic and non-metallic minerals, coal and oil shale" },
            ],
          },
          stages: {
            title: "From the region to the target",
            intro: "Each stage looks at a smaller area in more detail, until a target is ready to drill.",
            office: {
              name: "Mineral Resource Research Executive Office",
              with: ["Geothermal Resource Research", "Geophysics Research", "Drilling Services"],
            },
            items: [
              { title: "Reconnaissance", scale: "From 1:50,000", text: "Regional geological, geochemical and geophysical work picks out the areas worth a closer look." },
              { title: "Follow-up", scale: "Narrower areas", text: "The most promising areas are mapped and sampled in more detail to confirm what is there." },
              { title: "Detailed exploration", scale: "Down to 1:2,000", text: "Targets are drilled and evaluated so that the size and quality of a deposit can be judged." },
            ],
          },
          groups: {
            title: "What we look for",
            intro: "Ethiopia's geology holds a wide range of commodities. The desk explores for all of them.",
            items: [
              { title: "Metallic minerals", text: "Gold, base metals, nickel, chromium, tantalum, iron and platinum.", icon: "gem", color: "#B98A2E" },
              { title: "Industrial minerals", text: "Raw materials for cement, glass, ceramics and refractories.", icon: "factory", color: "#6B7F99" },
              { title: "Agro-minerals", text: "Potash, phosphate, sulphur and other rocks for soil fertility.", icon: "leaf", color: "#6F8443" },
              { title: "Construction minerals", text: "Aggregates, sand and dimension stones.", icon: "building", color: "#A57A57" },
              { title: "Gemstones", text: "Emerald, peridot, opal, aquamarine and sapphire.", icon: "gem", color: "#3F7F74" },
              { title: "Energy minerals", text: "Coal and oil shale, and minerals for batteries.", icon: "zap", color: "#4A3A2E" },
            ],
          },
          methods: {
            title: "How we explore",
            items: [
              { title: "Geological mapping", text: "Rocks, structures and signs of mineralization mapped in the field.", icon: "map" },
              { title: "Geochemistry", text: "Rock, soil and sediment samples analysed for the elements that point to a deposit.", icon: "flask" },
              { title: "Geophysics", text: "Surveys that see below the surface, with the Geophysics Research desk.", icon: "wave" },
              { title: "Drilling", text: "Core from the target, drilled by the Institute's own Drilling Services.", icon: "drill" },
            ],
          },
          links: {
            title: "Where the results go",
            items: [
              { title: "Reports", text: "Exploration and assessment reports from Institute projects.", href: "/products/reports", icon: "file" },
              { title: "Geological Maps", text: "Geological and mineral maps at national and regional scales.", href: "/products/geological-maps", icon: "map" },
              { title: "Laboratory", text: "Chemical and mineral analysis of exploration samples.", href: "/services/laboratory", icon: "flask" },
              { title: "Drilling", text: "Exploration drilling for mineral targets.", href: "/services/drilling", icon: "drill" },
            ],
          },
        },
      },
      {
        slug: "geophysics",
        title: { en: "Geophysics", am: "ጂኦፊዚክስ" },
        summary: {
          en: "Measuring the physical properties of rocks to see what lies below the surface.",
          am: "ከመሬት በታች ያለውን ለማወቅ የአለቶችን ፊዚካዊ ባሕሪያት መለካት።",
        },
        // Sources: org chart (Geophysics Research desk), Directorate presentation (ground gravity, airborne magnetic and
        // radiometric surveys, petrophysical lab), Overview GIE (residual gravity anomaly map, ~30% airborne coverage,
        // airborne survey map), Geothermal 2023 (resistivity model).
        intro: [
          "The Geophysics Research desk measures the physical properties of the ground, such as gravity, magnetism, natural radioactivity and electrical resistivity, to map geology that cannot be seen at the surface.",
          "Its surveys help find mineral and geothermal resources, and feed the integrated geoscience maps the Institute produces with geology and geochemistry.",
        ],
        highlightsTitle: "How we measure",
        highlights: [
          { title: "Ground gravity", text: "Gravity measured at stations on the ground shows where denser or lighter rocks lie below." },
          { title: "Airborne magnetics and radiometrics", text: "Surveys flown over large areas record the magnetism and natural radioactivity of rocks." },
          { title: "Resistivity", text: "Electrical surveys build a resistivity model of the subsurface from how well rocks conduct." },
          { title: "Petrophysics", text: "Rock samples are measured for magnetic susceptibility, remanent magnetic intensity and density." },
        ],
        research: {
          introTitle: "Seeing below the surface",
          mapFeature: {
            image: {
              src: "/research/geophysics/gravity-map.jpg",
              alt: "Residual gravity anomaly map of Ethiopia at 1:500,000, from high (pink and red) to low (blue)",
              width: 680,
              height: 548,
            },
            caption: "Residual gravity anomaly map of Ethiopia, Geological Survey of Ethiopia. Pink and red show higher gravity, where rocks are denser; blue shows lower gravity.",
            office: {
              name: "Mineral Resource Research Executive Office",
              with: ["Mineral Exploration Research", "Geothermal Resource Research", "Drilling Services"],
            },
            facts: {
              title: "About the gravity map",
              items: [
                { label: "Map", value: "Residual gravity anomaly" },
                { label: "Scale", value: "1:500,000" },
                { label: "Bouguer density", value: "2.67 g/cm³" },
                { label: "Contour interval", value: "10 mGal" },
                { label: "Range shown", value: "−80 to +90 mGal" },
              ],
            },
          },
          methods: {
            title: "How we measure",
            intro: "Four kinds of measurement, each sensing a different property of the rocks.",
            items: [
              { title: "Ground gravity", text: "Gravity measured at stations on the ground shows where denser or lighter rocks lie below.", icon: "gravity", note: "National 1:500,000 residual gravity anomaly map" },
              { title: "Airborne magnetics and radiometrics", text: "Surveys flown over large areas record the magnetism and natural radioactivity of rocks.", icon: "plane", note: "About 30% of the country covered" },
              { title: "Resistivity", text: "Electrical surveys build a resistivity model of the subsurface from how well rocks conduct.", icon: "wave", note: "Locating geothermal reservoirs" },
              { title: "Petrophysics", text: "Rock samples are measured for magnetic susceptibility, remanent magnetic intensity and density.", icon: "flask", note: "Checking survey results against the rocks" },
            ],
          },
          timeline: {
            title: "Airborne surveys over the years",
            intro: "About 30% of the country has airborne magnetic and radiometric coverage, flown for petroleum, mineral and geothermal exploration.",
            note: "From the Institute's map of airborne surveys. Areas flown after 2002 for mineral and petroleum exploration are not shown.",
            categories: [
              { name: "Petroleum", color: "#4E8A3C" },
              { name: "Minerals", color: "#3F6FA8" },
              { name: "Geothermal", color: "#C8875A" },
            ],
            items: [
              { name: "Sinclair", year: 1951, category: "Petroleum" },
              { name: "Hunting", year: 1968, category: "Geothermal" },
              { name: "UNDP", year: 1970, category: "Minerals" },
              { name: "Teneco", year: 1970, category: "Petroleum" },
              { name: "Hunting", year: 1971, category: "Minerals" },
              { name: "Whitestone", year: 1976, category: "Petroleum" },
              { name: "Chevron", year: 1983, category: "Petroleum" },
              { name: "DGHEM (after UNDP 1970)", year: 1993, category: "Minerals" },
              { name: "GSF", year: 1996, category: "Minerals" },
            ],
          },
          links: {
            title: "Where the results go",
            items: [
              { title: "Geological Maps", text: "Geological and geophysical maps at national and regional scales.", href: "/products/geological-maps", icon: "map" },
              { title: "Reports", text: "Survey and interpretation reports from Institute projects.", href: "/products/reports", icon: "file" },
              { title: "Mineral Exploration", text: "Geophysics helps delineate mineral targets.", href: "/research/mineral-exploration", icon: "gem" },
              { title: "Geoscience Data", text: "The national archive of geophysical data.", href: "/services/geoscience-data", icon: "database" },
            ],
          },
        },
      },
      {
        slug: "geochemistry",
        title: { en: "Geochemistry", am: "ጂኦኬሚስትሪ" },
        summary: {
          en: "Studying the chemistry of rocks, soils, sediments and water to find mineral prospects.",
          am: "የማዕድን ተስፋ ያላቸውን ቦታዎች ለማግኘት የአለቶችን፣ የአፈርን፣ የደለልንና የውሃን ኬሚስትሪ ማጥናት።",
        },
        // Sources: org chart (Geochemistry Research desk, Geoscience Research Executive Office), Directorate presentation
        // (process map, mineral-focused geochemical mapping, 2013 geochemical coverage map), Overview GIE (integrated
        // geoscience map scales; Geoscience Laboratory instruments and sample types).
        intro: [
          "The Geochemistry Research desk studies the chemistry of rocks, soils, sediments and water to find where elements of economic interest are concentrated, and what that says about the geology below.",
          "Its sampling and mapping produce geochemical maps and reports that point to mineral prospects, and add to the integrated geoscience maps made with the Geoscience Mapping desk.",
        ],
        highlightsTitle: "What we study",
        highlights: [
          { title: "Geochemical and alteration characteristics", text: "How the chemistry of rocks has changed around mineralized zones." },
          { title: "Rock-type and structural controls", text: "Which rocks and structures host or guide mineralization." },
          { title: "Economic mineral prospects", text: "Integrated geology and geochemistry maps that pick out prospects." },
        ],
        research: {
          introTitle: "What the desk does",
          office: {
            name: "Geoscience Research Executive Office",
            with: ["Geoscience Mapping Research", "Geohazard and Geotechnical Research", "Geoscience Information"],
          },
          glance: {
            title: "At a glance",
            items: [
              { label: "Executive office", value: "Geoscience Research" },
              { label: "Samples", value: "Rock, soil, sediment, water and coal" },
              { label: "Laboratory methods", value: "AAS, XRF and XRD" },
              { label: "Map scales", value: "1:250,000 to 1:50,000" },
            ],
          },
          process: {
            title: "From the field to the map",
            intro: "Every geochemical map starts as a sample bag in the field.",
            items: [
              { title: "Collect in the field", text: "Geological and geochemical field data are collected, and samples are sent for laboratory study.", icon: "pin" },
              { title: "Analyse in the laboratory", text: "The Geoscience Laboratory determines the chemical content and minerals of each sample.", icon: "flask" },
              { title: "Interpret the results", text: "Field data and laboratory results are treated, analysed and interpreted together.", icon: "chart" },
              { title: "Map and report", text: "Final geochemical maps and reports are prepared for customers and stakeholders.", icon: "map" },
            ],
          },
          coverage: {
            title: "Where geochemical data exists",
            intro: "Project areas with geochemical coverage, numbered as on the map.",
            image: {
              src: "/research/geochemistry/coverage-map.jpg",
              alt: "Map of Ethiopia showing eight numbered geochemical survey and exploration project areas",
              width: 1118,
              height: 717,
            },
            caption: "Geochemical map coverage at different scales, from a 2013 Institute presentation.",
            items: [
              { n: 1, title: "UNDP Mineral Survey in two selected areas", region: "West and south", color: "#E8382E" },
              { n: 2, title: "Omo River Project", region: "Southwest", color: "#1E9A48" },
              { n: 3, title: "Adola Gold Exploration Project", region: "South", color: "#7FAF2A" },
              { n: 4, title: "Asosa–Kurmuk Gold and Base Metal Exploration Project", region: "West", color: "#C2188A" },
              { n: 5, title: "Guba–Oda Gold and Base Metal Exploration Project", region: "West", color: "#E2346E" },
              { n: 6, title: "Bulbul–Ageremaria–Moyale Gold and Base Metal Exploration Project", region: "South", color: "#E08A1E" },
              { n: 7, title: "Bure–Aberegele Gold and Base Metal Exploration Project", region: "North-west and north", color: "#2196D8" },
              { n: 8, title: "Western Tigray Gold and Base Metal Exploration Project", region: "North", color: "#9C2A8A" },
            ],
          },
          lab: {
            samplesTitle: "Samples we work with",
            samples: ["Rock", "Soil", "Sediment", "Water", "Coal"],
            methodsTitle: "Laboratory methods",
            methods: [
              { code: "AAS", name: "Atomic absorption spectrometry" },
              { code: "XRF", name: "X-ray fluorescence" },
              { code: "XRD", name: "X-ray diffraction" },
            ],
          },
          links: {
            title: "Where the results go",
            items: [
              { title: "Laboratory", text: "Chemical and mineral analysis of geological samples.", href: "/services/laboratory", icon: "flask" },
              { title: "Geological Maps", text: "Geological and geochemical maps at national and regional scales.", href: "/products/geological-maps", icon: "map" },
              { title: "Reports", text: "Mapping and exploration reports from Institute projects.", href: "/products/reports", icon: "file" },
              { title: "Mineral Exploration", text: "Geochemical anomalies help delineate mineral targets.", href: "/research/mineral-exploration", icon: "gem" },
            ],
          },
        },
      },
      {
        slug: "engineering-geology-geohazards",
        title: { en: "Engineering Geology & Geohazards", am: "ኢንጂነሪንግ ጂኦሎጂና የጂኦ አደጋዎች" },
        summary: {
          en: "Ground conditions for construction, and the study of landslides, unstable slopes and volcanic activity.",
          am: "ለግንባታ የመሬት ሁኔታ ጥናት፣ እንዲሁም የመሬት መንሸራተት፣ ያልተረጋጉ ተዳፋቶችና የእሳተ ገሞራ እንቅስቃሴ ጥናት።",
        },
        intro: [
          "The Geohazard and Geotechnical Research desk studies how the ground will behave under dams, roads, bridges, tunnels and landfill sites, and where landslides, unstable slopes and volcanic activity put people and infrastructure at risk.",
          "It makes engineering geological maps at 1:250,000, 1:50,000 and larger scales, investigates sites before construction, monitors slope stability and helps select construction materials.",
        ],
        highlightsTitle: "Focus areas",
        highlights: [
          { title: "Engineering geological mapping", text: "Maps of ground conditions at 1:250,000, 1:50,000 and larger scales." },
          { title: "Site investigations", text: "Geotechnical and geohazard investigations for dams, roads, bridges, tunnels and landfill sites." },
          { title: "Slope stability monitoring", text: "Unstable slopes are watched so that movement is noticed early." },
          { title: "Construction materials", text: "Help in selecting suitable rock, soil and aggregate for construction." },
        ],
        research: {
          introTitle: "What the desk does",
          office: {
            name: "Geoscience Research Executive Office",
            with: ["Geoscience Mapping Research", "Geochemistry Research", "Geoscience Information"],
          },
          glance: {
            title: "At a glance",
            items: [
              { label: "Executive office", value: "Geoscience Research" },
              { label: "Map scales", value: "1:250,000, 1:50,000 and larger" },
              { label: "Sites", value: "Dams, roads, bridges, tunnels, landfill sites" },
              { label: "1:250,000 coverage", value: "More than 60% of the country" },
            ],
          },
          sheets: {
            title: "Mapped sheet by sheet",
            intro:
              "Ethiopia is mapped at 1:250,000 on a grid of map sheets. More than 60% of the country has engineering geological and geohazard coverage at this scale.",
            note: "Redrawn from the Institute's coverage map. Sheet names and status as on that map. Years are in the Ethiopian calendar; sheets shown as planned may since have been completed.",
            playLabel: "Show coverage year by year",
            columns: 10,
            rows: 12,
            statuses: [
              { key: "c", label: "Covered up to 2009 E.C.", color: "#E7A3C4", animate: 0 },
              { key: "n", label: "Covered in 2010 E.C.", color: "#8CC9E6", animate: 1.1 },
              { key: "p", label: "Planned for 2011 E.C.", color: "#B9DC8E", animate: 1.9 },
              { key: "u", label: "Not yet covered", color: "#FFFFFF", animate: null },
            ],
            items: [
              { row: 0, col: 2, name: "Gulch", status: "p" },
              { row: 0, col: 3, name: "Axum", status: "c" },
              { row: 0, col: 4, name: "Adigrat", status: "c" },
              { row: 0, col: 5, name: "Dafta Meda", status: "u" },
              { row: 1, col: 2, name: "Adiramtse", status: "p" },
              { row: 1, col: 3, name: "Adi Arkay", status: "c" },
              { row: 1, col: 4, name: "Mekele", status: "c" },
              { row: 1, col: 5, name: "Afrera Yechew Hayk", status: "u" },
              { row: 2, col: 1, name: "West of Gonder", status: "p" },
              { row: 2, col: 2, name: "Gonder", status: "c" },
              { row: 2, col: 3, name: "Yifag", status: "n" },
              { row: 2, col: 4, name: "Maychew", status: "c" },
              { row: 2, col: 5, name: "Urikemam Terara", status: "u" },
              { row: 2, col: 6, name: "Alela", status: "u" },
              { row: 3, col: 1, name: "Mankush", status: "p" },
              { row: 3, col: 2, name: "Bahir Dar", status: "c" },
              { row: 3, col: 3, name: "Debre Tabor", status: "c" },
              { row: 3, col: 4, name: "Dese", status: "c" },
              { row: 3, col: 5, name: "Serdo", status: "n" },
              { row: 4, col: 0, name: "West of Asosa", status: "u" },
              { row: 4, col: 1, name: "Asosa", status: "c" },
              { row: 4, col: 2, name: "Bure", status: "c" },
              { row: 4, col: 3, name: "Debre Markos", status: "c" },
              { row: 4, col: 4, name: "Were Ilu", status: "c" },
              { row: 4, col: 5, name: "Ayelu Terara", status: "p" },
              { row: 4, col: 6, name: "Aysha", status: "u" },
              { row: 5, col: 0, name: "Tosho Terara", status: "u" },
              { row: 5, col: 1, name: "Gimbi", status: "u" },
              { row: 5, col: 2, name: "Nekemte", status: "u" },
              { row: 5, col: 3, name: "Addis Abeba", status: "c" },
              { row: 5, col: 4, name: "Debre Birhan", status: "c" },
              { row: 5, col: 5, name: "Dire Dawa", status: "c" },
              { row: 5, col: 6, name: "Harar", status: "c" },
              { row: 6, col: 0, name: "Itang", status: "u" },
              { row: 6, col: 1, name: "Gore", status: "c" },
              { row: 6, col: 2, name: "Arjo", status: "p" },
              { row: 6, col: 3, name: "Akaki Beseka", status: "c" },
              { row: 6, col: 4, name: "Nazret", status: "c" },
              { row: 6, col: 5, name: "Bedesa", status: "p" },
              { row: 6, col: 6, name: "Choba", status: "u" },
              { row: 6, col: 7, name: "Degah Bur", status: "u" },
              { row: 7, col: 0, name: "Tori", status: "u" },
              { row: 7, col: 1, name: "Gecha", status: "p" },
              { row: 7, col: 2, name: "Jima", status: "c" },
              { row: 7, col: 3, name: "Hosaina", status: "c" },
              { row: 7, col: 4, name: "Asela", status: "c" },
              { row: 7, col: 5, name: "Ginnir", status: "p" },
              { row: 7, col: 6, name: "Daga Medo", status: "u" },
              { row: 7, col: 7, name: "East of Daga Medo", status: "u" },
              { row: 7, col: 8, name: "Elmo Dere", status: "u" },
              { row: 7, col: 9, name: "East of Elmo Dere", status: "u" },
              { row: 8, col: 1, name: "Maji", status: "n" },
              { row: 8, col: 2, name: "Dime", status: "p" },
              { row: 8, col: 3, name: "Dila", status: "c" },
              { row: 8, col: 4, name: "Dodola (Goba)", status: "n" },
              { row: 8, col: 5, name: "Magalo", status: "u" },
              { row: 8, col: 6, name: "Imi", status: "u" },
              { row: 8, col: 7, name: "Kebri Dehar", status: "u" },
              { row: 8, col: 8, name: "Warder", status: "u" },
              { row: 9, col: 1, name: "Chido", status: "u" },
              { row: 9, col: 2, name: "Bako", status: "n" },
              { row: 9, col: 3, name: "Agere Maryam", status: "c" },
              { row: 9, col: 4, name: "Negele", status: "p" },
              { row: 9, col: 5, name: "Fil Tu", status: "u" },
              { row: 9, col: 6, name: "El Kere", status: "u" },
              { row: 9, col: 7, name: "Kelafo", status: "u" },
              { row: 9, col: 8, name: "Kelafo East", status: "u" },
              { row: 10, col: 2, name: "Istifanos Hayk", status: "u" },
              { row: 10, col: 3, name: "Yableo", status: "c" },
              { row: 10, col: 4, name: "Wachile", status: "p" },
              { row: 10, col: 5, name: "Sede", status: "u" },
              { row: 10, col: 6, name: "Dolo", status: "u" },
              { row: 11, col: 3, name: "Sololo", status: "c" },
              { row: 11, col: 4, name: "Moyale", status: "c" },
            ],
          },
          methods: {
            title: "What the work covers",
            cards: true,
            items: [
              { title: "Engineering geological mapping", text: "Maps of ground conditions at 1:250,000, 1:50,000 and larger scales.", icon: "map" },
              { title: "Site investigations", text: "Geotechnical and geohazard investigations for dams, roads, bridges, tunnels and landfill sites.", icon: "search" },
              { title: "Slope stability monitoring", text: "Unstable slopes are watched so that movement is noticed early.", icon: "wave" },
              { title: "Construction materials", text: "Help in selecting suitable rock, soil and aggregate for construction.", icon: "brick" },
            ],
          },
          hazards: {
            title: "Hazards we study",
            items: [
              { title: "Landslides", text: "Where landslides have happened or could happen, and what they would affect.", icon: "mountain" },
              { title: "Slope instability", text: "Slopes are monitored so that movement is noticed before it damages roads, homes or services.", icon: "trend" },
              { title: "Volcanic activity", text: "Volcanic hazards are studied for their impact on infrastructure and communities.", icon: "flame" },
            ],
          },
          tests: [
            {
              title: "Tests in the borehole",
              text: "Carried out with the Institute's Drilling Services.",
              icon: "drill",
              items: ["Standard Penetration Test (SPT)", "Packer permeability test", "Piezometer installation", "Core orientation test"],
            },
            {
              title: "Tests in the laboratory",
              text: "Carried out in the Geoscience Laboratory.",
              icon: "flask",
              items: ["Compressive strength", "Shear strength", "Cone penetrometer", "Consolidation"],
            },
          ],
          links: {
            title: "Where the results go",
            items: [
              { title: "Drilling", text: "Geotechnical tests in boreholes, from SPT to packer tests.", href: "/services/drilling", icon: "drill" },
              { title: "Laboratory", text: "Strength and consolidation tests on soil and rock.", href: "/services/laboratory", icon: "flask" },
              { title: "Geological Maps", text: "Engineering geological maps at 1:250,000 and larger scales.", href: "/products/geological-maps", icon: "map" },
              { title: "Reports", text: "Investigation and mapping reports from Institute projects.", href: "/products/reports", icon: "file" },
            ],
          },
        },
      },
    ],
  },
};

export function getSectionPage(key: Section["key"], slug: string) {
  const section = GIE_SECTIONS[key];
  const page = section.pages.find((p) => p.slug === slug);
  return page ? { section, page } : null;
}

export function toLocale(value: string): Locale {
  return value === "am" ? "am" : "en";
}
