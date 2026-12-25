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

export type SectionPageContent = {
  slug: string;
  title: Text;
  summary: Text;
  intro: string[];
  highlightsTitle: string;
  highlights: { title: string; text: string }[];
  details?: SectionDetails;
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
        slug: "geological-mapping",
        title: { en: "Geological Mapping", am: "የጂኦሎጂ ካርታ ሥራ" },
        summary: {
          en: "Systematic mapping of Ethiopia's rocks, structures and landforms.",
          am: "የኢትዮጵያን አለቶች፣ መዋቅሮችና የመሬት ገጽታዎች በስልት ካርታ ማዘጋጀት።",
        },
        intro: [
          "The Geological Mapping department produces the geological maps that underpin all other geoscience work in Ethiopia.",
          "Field teams combine traditional mapping with remote sensing and digital data capture.",
        ],
        highlightsTitle: "Focus areas",
        highlights: [
          { title: "Regional mapping", text: "Systematic coverage of the country at regional scales." },
          { title: "Detailed mapping", text: "Larger-scale mapping of areas of particular interest." },
          { title: "Remote sensing", text: "Satellite and aerial data to guide and extend field work." },
          { title: "Structural geology", text: "Faults, folds and the tectonic history of the Rift and highlands." },
        ],
      },
      {
        slug: "mineral-exploration",
        title: { en: "Mineral Exploration", am: "የማዕድን ፍለጋ" },
        summary: {
          en: "Locating and assessing the country's metallic and industrial minerals.",
          am: "የሀገሪቱን የብረት ነክና የኢንዱስትሪ ማዕድናት ማፈላለግና መገምገም።",
        },
        intro: [
          "The Mineral Exploration department identifies and evaluates mineral resources to inform national planning and attract investment.",
          "Its work ranges from regional prospecting to detailed evaluation of promising targets.",
        ],
        highlightsTitle: "Focus areas",
        highlights: [
          { title: "Metallic minerals", text: "Gold, base metals and other metallic commodities." },
          { title: "Industrial minerals", text: "Construction materials and minerals for industry." },
          { title: "Gemstones", text: "Occurrence and quality of Ethiopian gemstones." },
          { title: "Target evaluation", text: "Follow-up work on the most promising prospects." },
        ],
      },
      {
        slug: "geophysics",
        title: { en: "Geophysics", am: "ጂኦፊዚክስ" },
        summary: {
          en: "Measuring the physical properties of the earth to see below the surface.",
          am: "ከመሬት በታች ያለውን ለማወቅ የመሬትን ፊዚካዊ ባሕሪያት መለካት።",
        },
        intro: [
          "The Geophysics department uses physical measurements to map geology that cannot be seen at the surface.",
          "Its surveys support mineral exploration, groundwater studies, geothermal development and geohazard monitoring.",
        ],
        highlightsTitle: "Focus areas",
        highlights: [
          { title: "Airborne surveys", text: "Magnetic and radiometric data over large areas." },
          { title: "Ground surveys", text: "Gravity, magnetic, electrical and electromagnetic methods." },
          { title: "Seismology", text: "Monitoring earthquakes and ground movement." },
          { title: "Data processing", text: "Interpretation and modelling of geophysical data." },
        ],
      },
      {
        slug: "geochemistry",
        title: { en: "Geochemistry", am: "ጂኦኬሚስትሪ" },
        summary: {
          en: "Studying the chemistry of rocks, soils, sediments and water.",
          am: "የአለቶች፣ የአፈር፣ የደለልና የውሃ ኬሚካላዊ ይዘት ማጥናት።",
        },
        intro: [
          "The Geochemistry department studies the chemical make-up of the earth's materials to find resources and understand the environment.",
          "Its surveys and studies feed into exploration, environmental monitoring and public health work.",
        ],
        highlightsTitle: "Focus areas",
        highlights: [
          { title: "Geochemical mapping", text: "Regional surveys of soils and stream sediments." },
          { title: "Exploration geochemistry", text: "Sampling programmes to find mineral deposits." },
          { title: "Environmental geochemistry", text: "Natural and man-made elements in soil and water." },
          { title: "Geothermal fluids", text: "Chemistry of hot springs and geothermal systems." },
        ],
      },
      {
        slug: "hydrogeology",
        title: { en: "Hydrogeology", am: "ሀይድሮጂኦሎጂ" },
        summary: {
          en: "Investigating groundwater: where it is, how much there is and its quality.",
          am: "የከርሰ ምድር ውሃ የሚገኝበትን፣ መጠኑንና ጥራቱን ማጥናት።",
        },
        intro: [
          "The Hydrogeology department studies Ethiopia's groundwater resources to support water supply, agriculture and industry.",
          "Its work helps planners decide where to drill, how much water can be used sustainably, and how to protect it.",
        ],
        highlightsTitle: "Focus areas",
        highlights: [
          { title: "Hydrogeological mapping", text: "Maps of aquifers and groundwater potential." },
          { title: "Groundwater assessment", text: "Quantity, recharge and sustainable yield." },
          { title: "Water quality", text: "Natural water quality, including fluoride and other hazards." },
          { title: "Monitoring", text: "Long-term observation of groundwater levels." },
        ],
      },
      {
        slug: "engineering-geology-geohazards",
        title: { en: "Engineering Geology & Geohazards", am: "ኢንጂነሪንግ ጂኦሎጂና የጂኦ አደጋዎች" },
        summary: {
          en: "Ground conditions for infrastructure, and the study of earthquakes, volcanoes and landslides.",
          am: "ለመሠረተ ልማት የመሬት ሁኔታ ጥናት እንዲሁም የመሬት መንቀጥቀጥ፣ የእሳተ ገሞራና የመሬት መንሸራተት ጥናት።",
        },
        intro: [
          "The Engineering Geology & Geohazards department studies how the ground behaves, so that infrastructure is built safely and communities are protected.",
          "Its work is especially important along the Rift Valley, where earthquakes, volcanic activity and ground cracking occur.",
        ],
        highlightsTitle: "Focus areas",
        highlights: [
          { title: "Engineering geology", text: "Ground conditions for dams, roads, tunnels and buildings." },
          { title: "Seismic hazard", text: "Earthquake hazard assessment and mapping." },
          { title: "Volcanic hazard", text: "Monitoring and assessment of active volcanoes." },
          { title: "Landslides", text: "Mapping landslide-prone areas and advising on mitigation." },
        ],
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
