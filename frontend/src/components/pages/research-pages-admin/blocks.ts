/**
 * What can be edited on a Geological Research page, block by block. The editor draws its forms
 * from these descriptions, so a block's fields are listed once, here. Mirrors ResearchDetails in
 * lib/gie-sections.ts and the research schema in backend/validators/servicePage.
 */

export type Obj = Record<string, unknown>;

export type FieldDef =
    | {
          key: string;
          label: string;
          kind: "text" | "textarea" | "number" | "color" | "icon" | "checkbox" | "strings" | "animate";
          optional?: boolean;
          hint?: string;
          /** Take the full width of the form. */
          wide?: boolean;
      }
    | { key: string; label: string; kind: "select"; options: (block: Obj) => string[]; optional?: boolean; hint?: string; wide?: boolean }
    | {
          key: string;
          label: string;
          kind: "items";
          what: string;
          fields: FieldDef[];
          newItem: () => Obj;
          /** One line per item, for long lists such as map sheets. */
          compact?: boolean;
          optional?: boolean;
          hint?: string;
          wide?: boolean;
      }
    | { key: string; label: string; kind: "object"; fields: FieldDef[]; newValue: () => Obj; optional?: boolean; hint?: string; wide?: boolean }
    | { key: string; label: string; kind: "image"; optional?: boolean; hint?: string; wide?: boolean };

export type BlockKey =
    | "office"
    | "glance"
    | "stages"
    | "mapFeature"
    | "sheets"
    | "process"
    | "groups"
    | "methods"
    | "timeline"
    | "coverage"
    | "lab"
    | "hazards"
    | "tests"
    | "links";

export type BlockDef = {
    key: BlockKey;
    label: string;
    meta: string;
    hint: string;
    /** data-preview name of the part on the page. */
    preview: string;
    /** Most blocks are one object; "tests" is a list. */
    list?: { what: string; fields: FieldDef[]; newItem: () => Obj };
    fields?: FieldDef[];
    newValue: () => Obj | Obj[];
};

const office: FieldDef = {
    key: "office",
    label: "Executive office line",
    kind: "object",
    optional: true,
    hint: "“Part of the … Executive Office, with …”",
    newValue: () => ({ name: "", with: [] }),
    fields: [
        { key: "name", label: "Executive office", kind: "text", wide: true },
        { key: "with", label: "Together with (desks)", kind: "strings", wide: true },
    ],
};

const labelValues = (key: string, label: string, optional = false): FieldDef => ({
    key,
    label,
    kind: "object",
    optional,
    newValue: () => ({ title: "", items: [{ label: "", value: "" }] }),
    fields: [
        { key: "title", label: "Heading", kind: "text", wide: true },
        {
            key: "items",
            label: "Rows",
            kind: "items",
            what: "row",
            wide: true,
            newItem: () => ({ label: "", value: "" }),
            fields: [
                { key: "label", label: "Label", kind: "text" },
                { key: "value", label: "Value", kind: "text" },
            ],
        },
    ],
});

const heading: FieldDef[] = [
    { key: "title", label: "Heading", kind: "text", wide: true },
    { key: "intro", label: "Introduction", kind: "textarea", optional: true, wide: true },
];

const iconItem = (what: string, extra: FieldDef[] = []): FieldDef => ({
    key: "items",
    label: `${what[0].toUpperCase()}${what.slice(1)}s`,
    kind: "items",
    what,
    wide: true,
    newItem: () => ({ title: "", text: "", icon: "map" }),
    fields: [
        { key: "title", label: "Title", kind: "text" },
        { key: "icon", label: "Icon", kind: "icon" },
        { key: "text", label: "Text", kind: "textarea", wide: true },
        ...extra,
    ],
});

const sizedImage: FieldDef = { key: "image", label: "Map image", kind: "image", wide: true };

export const BLOCKS: BlockDef[] = [
    {
        key: "office",
        label: "Executive office",
        meta: "Line under the introduction",
        hint: "Names the executive office the desk belongs to and the desks it works with.",
        preview: "intro",
        newValue: () => ({ name: "", with: [] }),
        fields: (office as { fields: FieldDef[] }).fields,
    },
    {
        key: "glance",
        label: "At a glance",
        meta: "Box beside the introduction",
        hint: "Short facts beside the introduction. Not shown when the page has a map beside the introduction.",
        preview: "intro",
        newValue: () => ({ title: "At a glance", items: [{ label: "", value: "" }] }),
        fields: (labelValues("glance", "At a glance") as { fields: FieldDef[] }).fields,
    },
    {
        key: "mapFeature",
        label: "Map with magnifier",
        meta: "Map beside the introduction",
        hint: "A map beside the introduction that visitors can magnify, with a box of facts about it.",
        preview: "intro",
        newValue: () => ({ image: null, caption: "" }),
        fields: [sizedImage, { key: "caption", label: "Caption", kind: "textarea", wide: true }, labelValues("facts", "Facts about the map", true), office],
    },
    {
        key: "stages",
        label: "Stages",
        meta: "Dark band that zooms in",
        hint: "Up to six stages from a wide area to a target. The band zooms in one step per stage.",
        preview: "stages",
        newValue: () => ({ title: "", items: [{ title: "", scale: "", text: "" }] }),
        fields: [
            ...heading,
            office,
            {
                key: "items",
                label: "Stages",
                kind: "items",
                what: "stage",
                wide: true,
                newItem: () => ({ title: "", scale: "", text: "" }),
                fields: [
                    { key: "title", label: "Title", kind: "text" },
                    { key: "scale", label: "Scale", kind: "text", hint: "e.g. From 1:50,000" },
                    { key: "text", label: "Text", kind: "textarea", wide: true },
                ],
            },
        ],
    },
    {
        key: "sheets",
        label: "Map sheet grid",
        meta: "Interactive grid of map sheets",
        hint: "Each sheet has a row (0 is the top) and a column (0 is the left), and one of the statuses.",
        preview: "sheets",
        newValue: () => ({
            title: "",
            intro: "",
            note: "",
            playLabel: "Show coverage year by year",
            columns: 10,
            rows: 12,
            statuses: [{ key: "c", label: "Covered", color: "#E7A3C4", animate: 0 }],
            items: [],
        }),
        fields: [
            { key: "title", label: "Heading", kind: "text", wide: true },
            { key: "intro", label: "Introduction", kind: "textarea", wide: true },
            { key: "note", label: "Note under the grid", kind: "textarea", wide: true },
            { key: "playLabel", label: "Play button", kind: "text" },
            { key: "columns", label: "Columns", kind: "number" },
            { key: "rows", label: "Rows", kind: "number" },
            {
                key: "statuses",
                label: "Statuses",
                kind: "items",
                what: "status",
                wide: true,
                hint: "Fill-in delay: seconds after the grid appears when that status's sheets fill in. Leave empty for no animation.",
                newItem: () => ({ key: "", label: "", color: "#FFFFFF", animate: null }),
                fields: [
                    { key: "key", label: "Short code", kind: "text", hint: "a–z or 0–9, up to 8" },
                    { key: "label", label: "Label", kind: "text" },
                    { key: "color", label: "Colour", kind: "color" },
                    { key: "animate", label: "Fill-in delay (s)", kind: "animate" },
                ],
            },
            {
                key: "items",
                label: "Map sheets",
                kind: "items",
                what: "sheet",
                compact: true,
                wide: true,
                newItem: () => ({ row: 0, col: 0, name: "", status: "" }),
                fields: [
                    { key: "name", label: "Sheet name", kind: "text" },
                    { key: "row", label: "Row", kind: "number" },
                    { key: "col", label: "Column", kind: "number" },
                    { key: "status", label: "Status", kind: "select", options: (b) => ((b.statuses as Obj[]) ?? []).map((s) => String(s.key)) },
                ],
            },
        ],
    },
    {
        key: "process",
        label: "Process steps",
        meta: "Steps on a dashed track",
        hint: "Steps in order. A sample bag moves from step to step on large screens.",
        preview: "process",
        newValue: () => ({ title: "", items: [{ title: "", text: "", icon: "pin" }] }),
        fields: [...heading, iconItem("step")],
    },
    {
        key: "groups",
        label: "What we work on",
        meta: "Coloured cards",
        hint: "Cards with an icon in their own colour.",
        preview: "groups",
        newValue: () => ({ title: "", items: [{ title: "", text: "", icon: "gem", color: "#B98A2E" }] }),
        fields: [...heading, iconItem("card", [{ key: "color", label: "Colour", kind: "color" }])],
    },
    {
        key: "methods",
        label: "Methods",
        meta: "Cards or icon rows",
        hint: "Shown as cards when “Show as cards” is ticked or any item has a note; otherwise as icon rows.",
        preview: "methods",
        newValue: () => ({ title: "", items: [{ title: "", text: "", icon: "map" }] }),
        fields: [
            ...heading,
            { key: "cards", label: "Show as cards", kind: "checkbox" },
            iconItem("method", [{ key: "note", label: "Note at the bottom", kind: "text", optional: true, hint: "Optional, e.g. the result" }]),
        ],
    },
    {
        key: "timeline",
        label: "Timeline",
        meta: "Events on a line of years",
        hint: "Each event belongs to one category; visitors can pick out a category.",
        preview: "timeline",
        newValue: () => ({ title: "", categories: [{ name: "", color: "#3F6FA8" }], items: [] }),
        fields: [
            ...heading,
            { key: "note", label: "Note under the timeline", kind: "textarea", optional: true, wide: true },
            {
                key: "categories",
                label: "Categories",
                kind: "items",
                what: "category",
                wide: true,
                newItem: () => ({ name: "", color: "#3F6FA8" }),
                fields: [
                    { key: "name", label: "Name", kind: "text" },
                    { key: "color", label: "Colour", kind: "color" },
                ],
            },
            {
                key: "items",
                label: "Events",
                kind: "items",
                what: "event",
                compact: true,
                wide: true,
                newItem: () => ({ name: "", year: 2000, category: "" }),
                fields: [
                    { key: "name", label: "Name", kind: "text" },
                    { key: "year", label: "Year", kind: "number" },
                    { key: "category", label: "Category", kind: "select", options: (b) => ((b.categories as Obj[]) ?? []).map((c) => String(c.name)) },
                ],
            },
        ],
    },
    {
        key: "coverage",
        label: "Coverage map",
        meta: "Map with a numbered list",
        hint: "A map image with the areas on it listed by number and colour.",
        preview: "coverage",
        newValue: () => ({ title: "", image: null, caption: "", items: [] }),
        fields: [
            ...heading,
            sizedImage,
            { key: "caption", label: "Caption", kind: "textarea", wide: true },
            {
                key: "items",
                label: "Areas",
                kind: "items",
                what: "area",
                wide: true,
                newItem: () => ({ n: 1, title: "", region: "", color: "#E8382E" }),
                fields: [
                    { key: "n", label: "Number", kind: "number" },
                    { key: "title", label: "Name", kind: "text" },
                    { key: "region", label: "Region", kind: "text", optional: true },
                    { key: "color", label: "Colour", kind: "color" },
                ],
            },
        ],
    },
    {
        key: "lab",
        label: "Samples and methods",
        meta: "Chips and method tiles",
        hint: "Sample types as chips and laboratory methods as tiles.",
        preview: "lab",
        newValue: () => ({ samplesTitle: "Samples we work with", samples: [""], methodsTitle: "Laboratory methods", methods: [{ code: "", name: "" }] }),
        fields: [
            { key: "samplesTitle", label: "Samples heading", kind: "text" },
            { key: "methodsTitle", label: "Methods heading", kind: "text" },
            { key: "samples", label: "Samples", kind: "strings", wide: true },
            {
                key: "methods",
                label: "Methods",
                kind: "items",
                what: "method",
                wide: true,
                newItem: () => ({ code: "", name: "" }),
                fields: [
                    { key: "code", label: "Code", kind: "text", hint: "e.g. XRF" },
                    { key: "name", label: "Name", kind: "text" },
                ],
            },
        ],
    },
    {
        key: "hazards",
        label: "Hazards",
        meta: "Short list beside the tests",
        hint: "Shown in one row with the test lists.",
        preview: "hazards",
        newValue: () => ({ title: "Hazards we study", items: [{ title: "", text: "", icon: "mountain" }] }),
        fields: [{ key: "title", label: "Heading", kind: "text", wide: true }, iconItem("hazard")],
    },
    {
        key: "tests",
        label: "Tests",
        meta: "Lists of tests as chips",
        hint: "Tests done with other desks, e.g. in boreholes or in the laboratory.",
        preview: "hazards",
        newValue: () => [{ title: "", text: "", icon: "drill", items: [""] }],
        list: {
            what: "list",
            newItem: () => ({ title: "", text: "", icon: "drill", items: [""] }),
            fields: [
                { key: "title", label: "Heading", kind: "text" },
                { key: "icon", label: "Icon", kind: "icon" },
                { key: "text", label: "Line under the heading", kind: "text", optional: true, wide: true },
                { key: "items", label: "Tests", kind: "strings", wide: true },
            ],
        },
    },
    {
        key: "links",
        label: "Where the results go",
        meta: "Links to other pages",
        hint: "Links to pages on this site, such as /services/drilling.",
        preview: "links",
        newValue: () => ({ title: "Where the results go", items: [{ title: "", text: "", href: "/", icon: "file" }] }),
        fields: [
            { key: "title", label: "Heading", kind: "text", wide: true },
            {
                key: "items",
                label: "Links",
                kind: "items",
                what: "link",
                wide: true,
                newItem: () => ({ title: "", text: "", href: "/", icon: "file" }),
                fields: [
                    { key: "title", label: "Title", kind: "text" },
                    { key: "href", label: "Page", kind: "text", hint: "e.g. /services/drilling" },
                    { key: "icon", label: "Icon", kind: "icon" },
                    { key: "text", label: "Text", kind: "text", optional: true, wide: true },
                ],
            },
        ],
    },
];

/** First required field left empty, as a readable path, or null. */
export function firstEmpty(fields: FieldDef[], value: Obj, path = ""): string | null {
    for (const f of fields) {
        const v = value[f.key];
        const here = path ? `${path} › ${f.label}` : f.label;
        if (f.kind === "object") {
            if (v == null) {
                if (!f.optional) return here;
                continue;
            }
            const inner = firstEmpty(f.fields, v as Obj, here);
            if (inner) return inner;
        } else if (f.kind === "items") {
            const list = (v as Obj[]) ?? [];
            if (!list.length && !f.optional) return `${here} (add at least one)`;
            for (let i = 0; i < list.length; i++) {
                const inner = firstEmpty(f.fields, list[i], `${here} ${i + 1}`);
                if (inner) return inner;
            }
        } else if (f.kind === "strings") {
            const list = (v as string[]) ?? [];
            if (!list.length && !f.optional) return `${here} (add at least one)`;
            if (list.some((s) => !s.trim())) return `${here} (an empty line)`;
        } else if (f.kind === "image") {
            if (!v && !f.optional) return here;
            if (v && !String((v as Obj).alt ?? "").trim()) return `${here} › Description`;
        } else if (f.kind === "text" || f.kind === "textarea" || f.kind === "select") {
            if (!f.optional && !String(v ?? "").trim()) return here;
        }
    }
    return null;
}

/** Trim text and drop optional fields left empty, so the saved page stays tidy. */
export function cleanValue(fields: FieldDef[], value: Obj): Obj {
    const out: Obj = { ...value };
    for (const f of fields) {
        const v = out[f.key];
        if (f.kind === "text" || f.kind === "textarea" || f.kind === "select") {
            const t = String(v ?? "").trim();
            if (!t && f.optional) delete out[f.key];
            else out[f.key] = t;
        } else if (f.kind === "strings") {
            out[f.key] = ((v as string[]) ?? []).map((s) => s.trim());
        } else if (f.kind === "items") {
            out[f.key] = ((v as Obj[]) ?? []).map((item) => cleanValue(f.fields, item));
        } else if (f.kind === "object") {
            if (v == null) delete out[f.key];
            else out[f.key] = cleanValue(f.fields, v as Obj);
        } else if (f.kind === "checkbox") {
            if (!v) delete out[f.key];
        }
    }
    return out;
}
