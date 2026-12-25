"use client";
import React, { useState } from "react";
import { Eye, FileText } from "lucide-react";
import { useGetPetroleumRegulationProcessesQuery } from "@/redux/api/petroleumRegulationProcessApi";
import DocumentViewerDialog from "@/components/common/DocumentViewerDialog";
import { documentDisplayName } from "@/utils/documentName";
import { ResourcePageSkeleton } from "@/components/skeletons";
import type { PetroleumDirective, PetroleumRegulation } from "@/redux/types/petroleumRegulationProcess";

type BulletPoint = string | { text?: string };
type Step = { order?: number; description?: string };
type Objective = { title?: string | null; description?: string };

const PetroleumLegislationAndRegulationProcess = () => {
    const { data: processes, isLoading, error } = useGetPetroleumRegulationProcessesQuery({ published: true });

    // Get the first published process
    const processData = processes?.[0];

    if (isLoading) {
        return (
            <div className="container mx-auto py-12">
                <ResourcePageSkeleton />
            </div>
        );
    }

    if (error || !processData) {
        return (
            <div className="container mx-auto py-12 flex justify-center items-center min-h-[400px]">
                <div className="text-red-500">Failed to load legislation data. Please try again later.</div>
            </div>
        );
    }

    return <PetroleumLegislationView profile={processData} />;
};

/** Everything a legislation page needs; draft data from the admin editor fits this too. */
export type LegislationViewData = {
    regulations?: Partial<PetroleumRegulation>[];
    directives?: Partial<PetroleumDirective>[];
    attachments?: { petroleum_regulation_attachment_id?: string; label?: string; attachment?: { file_name?: string; file_path?: string } | null }[];
};

/**
 * The public "Legislation and regulation" page for one profile.
 * The admin preview renders this with unsaved draft data.
 */
export const PetroleumLegislationView = ({ profile: processData }: { profile: LegislationViewData }) => {
    // Sort regulations by order
    const sortedRegulations = [...(processData.regulations ?? [])].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

    // Separate directives by type
    const mainDirectives = processData.directives?.filter((d) => d.type === "main") || [];
    const subDirectives = processData.directives?.filter((d) => d.type === "sub") || [];

    // Get attachments for the sidebar
    const attachments = processData.attachments || [];

    return (
        <div className="container mx-auto py-12">
            <div className="grid lg:grid-cols-3 gap-12">
                {/* Main Content (Left, 2/3) */}
                <div className="lg:col-span-2 space-y-12">
                    {sortedRegulations.map((regulation, index) => (
                        <RegulationSection key={regulation.petroleum_regulation_id || index} regulation={regulation} first={index === 0} />
                    ))}

                    {/* Reference Section from Directive */}
                    {mainDirectives.map((directive, index) => (
                        <MainDirective key={directive.petroleum_directive_id || index} directive={directive} />
                    ))}
                </div>

                {/* Sidebar (Right, 1/3) */}
                <div className="lg:col-span-1">
                    <div className="sticky top-24 space-y-8">
                        <ImportantDocuments attachments={attachments} />

                        {/* Sub Directives (Contact/Help Cards) */}
                        {subDirectives.map((directive, index) => (
                            <SubDirective key={directive.petroleum_directive_id || index} directive={directive} />
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
};

/* The parts of the page, also shown one at a time by the admin editor. */

const renderBulletPoints = (bulletPoints?: BulletPoint[]) => {
    if (!bulletPoints || bulletPoints.length === 0) return null;
    return (
        <ul className="grid md:grid-cols-2 gap-y-2 gap-x-6 list-disc pl-5 text-gray-700">
            {bulletPoints.map((point, index) => (
                <li key={index} className="pl-1">{typeof point === "string" ? point : point.text}</li>
            ))}
        </ul>
    );
};

const renderSteps = (steps?: Step[]) => {
    if (!steps || steps.length === 0) return null;
    return (
        <ul className="space-y-4">
            {steps.map((step, index) => (
                <li key={index} className="flex gap-4 items-start bg-golden-dark10 p-4 rounded-xl">
                    <span className="flex-shrink-0 w-8 h-8 rounded-full bg-golden-dark20 flex items-center justify-center text-golden-dark font-bold text-sm">
                        {step.order || index + 1}
                    </span>
                    <p className="text-gray-700 leading-relaxed">{step.description}</p>
                </li>
            ))}
        </ul>
    );
};

const renderObjectives = (objectives?: Objective[]) => {
    if (!objectives || objectives.length === 0) return null;

    // Check if objectives have both title and description (structured content)
    const hasBothTitleAndDescription = objectives.some((obj) => obj.title && obj.title.trim() !== "" && obj.description);

    if (hasBothTitleAndDescription) {
        return (
            <div className="space-y-4">
                {objectives.map((obj, idx) => (
                    <div key={idx} className="italic text-gray-600 bg-gray-50 p-4 rounded-lg border-l-4 border-golden-dark20">
                        {obj.title && <h4 className="font-semibold mb-2 text-gray-800">{obj.title}</h4>}
                        <p>{obj.description}</p>
                    </div>
                ))}
            </div>
        );
    }

    // If only description exists (single paragraph style)
    if (objectives.length === 1 && !objectives[0].title) {
        return (
            <p className="italic text-gray-600 bg-gray-50 p-4 rounded-lg border-l-4 border-golden-dark20">{objectives[0].description}</p>
        );
    }

    // For multiple objectives without titles, render as italic list
    return (
        <div className="space-y-3">
            {objectives.map((obj, idx) => (
                <p key={idx} className="italic text-gray-600 bg-gray-50 p-4 rounded-lg border-l-4 border-golden-dark20">
                    {obj.description}
                </p>
            ))}
        </div>
    );
};

/** One regulation. The first on the page has the large heading. */
export function RegulationSection({ regulation, first }: { regulation: Partial<PetroleumRegulation>; first: boolean }) {
    return (
        <section className={!first ? "pt-6 border-t" : ""}>
            {first ? (
                <h1 className="text-3xl font-bold text-golden-dark mb-6">{regulation.title}</h1>
            ) : (
                <h2 className="text-2xl font-semibold text-golden-dark border-b border-golden-dark20 pb-2 mb-4">{regulation.title}</h2>
            )}

            {regulation.description && (
                <div className="space-y-4 text-gray-700 leading-relaxed mb-4">
                    {regulation.description.split("\n\n").map((paragraph, idx) => (
                        <p key={idx}>{paragraph}</p>
                    ))}
                </div>
            )}

            {renderObjectives(regulation.objectives)}
            {renderBulletPoints(regulation.bullet_points)}
            {renderSteps(regulation.steps)}
        </section>
    );
}

/** A main directive: the dark card under the regulations. */
export function MainDirective({ directive }: { directive: Partial<PetroleumDirective> }) {
    return (
        <section className="bg-gray-900 text-white p-6 border rounded-2xl shadow-xl">
            {directive.title && <p className="text-xl font-medium text-gray-200">{directive.title}</p>}
            {directive.description && <p className="text-lg font-medium text-gray-500">{directive.description}</p>}
        </section>
    );
}

/** A supporting directive: a card in the sidebar, with its link button. */
export function SubDirective({ directive }: { directive: Partial<PetroleumDirective> }) {
    return (
        <div className="bg-gray-50 rounded-2xl p-6 shadow-sm border border-gray-100">
            <h4 className="text-lg font-bold mb-2 text-golden-dark">{directive.title}</h4>
            <p className="text-sm text-gray-600 mb-4">{directive.description}</p>
            {directive.action_label && directive.action && (
                <a
                    href={directive.action}
                    target={directive.action.startsWith("http") ? "_blank" : "_self"}
                    rel={directive.action.startsWith("http") ? "noopener noreferrer" : ""}
                    className="block w-full py-3 bg-golden-dark text-white font-bold rounded-xl hover:bg-golden-darkHover transition-colors text-center shadow-md"
                >
                    {directive.action_label}
                </a>
            )}
        </div>
    );
}

/** The "Important Documents" box in the sidebar. Nothing when there are none. */
export function ImportantDocuments({ attachments }: { attachments: NonNullable<LegislationViewData["attachments"]> }) {
    if (attachments.length === 0) return null;
    return (
        <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
            <div className="bg-gray-50 px-6 py-4 border-b border-gray-100">
                <h3 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                    <FileText className="w-5 h-5 text-golden-dark" />
                    Important Documents
                    {attachments.length > 5 && (
                        <span className="text-sm font-normal text-gray-500 ml-2">({attachments.length} documents)</span>
                    )}
                </h3>
            </div>
            <div className={`p-4 space-y-2 ${attachments.length > 5 ? "max-h-[400px] overflow-y-auto" : ""}`}>
                {attachments.map((doc, index) => (
                    <ImportantDocumentRow key={doc.petroleum_regulation_attachment_id || index} doc={doc} />
                ))}
            </div>
        </div>
    );
}

/** One downloadable document; clicking it opens the document in a viewer on this page. */
function ImportantDocumentRow({ doc }: { doc: NonNullable<LegislationViewData["attachments"]>[number] }) {
    const [open, setOpen] = useState(false);
    const name = documentDisplayName(doc.label, doc.attachment?.file_name);
    const hasFile = !!doc.attachment?.file_path;
    return (
        <>
            <button
                type="button"
                disabled={!hasFile}
                onClick={() => setOpen(true)}
                aria-haspopup="dialog"
                className="group flex w-full flex-col p-3 rounded-xl text-left hover:bg-golden-dark10 transition-all border border-transparent hover:border-golden-dark20 focus-visible:outline-none focus-visible:border-golden-dark disabled:cursor-default"
            >
                <div className="flex w-full items-start justify-between gap-3">
                    <span className="text-sm font-medium text-gray-800 leading-snug group-hover:text-golden-dark">{name}</span>
                    {hasFile && (
                        <div className="flex-shrink-0 p-2 rounded-lg bg-gray-100 group-hover:bg-golden-dark text-gray-500 group-hover:text-white transition-colors">
                            <Eye className="w-4 h-4" aria-hidden />
                        </div>
                    )}
                </div>
                <span className="mt-1 text-[10px] uppercase tracking-wider font-bold text-gray-400 group-hover:text-golden-dark60">
                    {doc.attachment?.file_name?.split(".").pop() || "PDF"}
                </span>
            </button>
            {hasFile && <DocumentViewerDialog open={open} onOpenChange={setOpen} name={name} attachment={doc.attachment} />}
        </>
    );
}

export default PetroleumLegislationAndRegulationProcess;