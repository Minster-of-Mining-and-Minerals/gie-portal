"use client";

import React from "react";
import { useGetPetroleumProcessesQuery } from "@/redux/api/petroleumProcessApi";
import { CircleCheck, FileText } from "lucide-react";
import { ResourcePageSkeleton } from "@/components/skeletons";
import { getImageUrl, isImageAttachment } from "@/utils/fileUrl";
import { documentDisplayName } from "@/utils/documentName";
import type { PetroleumProcess, ProcessBlock, ProcessStep } from "@/redux/types/petroleumProcess";
import PublicEmptyState from "@/components/common/PublicEmptyState";
import { DocumentRow } from "@/components/common/DocumentViewerDialog";
import { useTranslations } from "next-intl";

/*
 * Colours come from the site theme: `primary` (the Institute's deep blue) for headings, numbers and
 * links, `golden-dark` (the gold of the section tabs) for accents and tints.
 */

const hasRealContent = (html: unknown) => {
    if (typeof html !== "string") return false;
    const trimmed = html.trim();
    if (!trimmed || trimmed === "<p></p>" || trimmed === "<p><br></p>") return false;
    return trimmed.replace(/<[^>]*>/g, "").trim().length > 0;
};

/* eslint-disable @typescript-eslint/no-explicit-any */
/** Identifies a file, so the page can list each document once. */
const docKey = (attachmentId: string | undefined, attachment: any): string | null =>
    attachment?.attachment_id ?? attachmentId ?? attachment?.file_path ?? null;

// Rich text sits inside "not-prose" (the page frame applies prose to everything), so style it here.
const RICH =
    "break-words leading-relaxed [&_p]:my-2 [&_ul]:my-2 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:my-2 [&_ol]:list-decimal [&_ol]:pl-5 [&_li]:my-1 [&_li]:pl-1 [&_li::marker]:text-golden-dark [&_a]:text-primary [&_a]:underline [&_a]:underline-offset-2 [&_strong]:font-semibold [&_strong]:text-gray-900 [&_img]:h-auto [&_img]:max-w-full";

const stepAnchor = (index: number) => `step-${index + 1}`;

export default function PetroleumApplicationProcess() {
    const { data, isLoading } = useGetPetroleumProcessesQuery();

    if (isLoading) {
        return <ResourcePageSkeleton />;
    }

    return <PetroleumApplicationProcessView process={data?.find((p) => p.published === true)} />;
}

/**
 * The public "Applying for petroleum" page, drawn from one process.
 * The admin preview renders this with unsaved draft data.
 */
export function PetroleumApplicationProcessView({ process: publishedProcess }: { process?: PetroleumProcess }) {
    const t = useTranslations("empty_state");
    const tp = useTranslations("petroleum_process");

    if (!publishedProcess) {
        return (
            <div className="container mx-auto py-20">
                <PublicEmptyState title={t("petroleum_process_title")} icon={FileText} />
            </div>
        );
    }

    const blocks = publishedProcess.process_blocks ?? [];
    const steps = publishedProcess.process_steps ?? [];
    // The first image attached to a block is shown as the overview picture; a PDF can't be.
    const overview = blocks
        .flatMap((block) => block.attachments ?? [])
        .map((a) => a.attachment)
        .find((a) => isImageAttachment(a));

    // Each document is listed once, where it is first needed; later mentions keep only their text.
    const seen = new Set<string>();
    const blockShown = blocks.map((block) =>
        (block.attachments ?? []).filter((a) => {
            if (!a.attachment?.file_path || isImageAttachment(a.attachment)) return false;
            const key = docKey(a.attachment_id, a.attachment);
            if (!key || seen.has(key)) return false;
            seen.add(key);
            return true;
        })
    );
    const stepRepeats = steps.map((step) =>
        (step.steps ?? []).map((task) => {
            const key = task.attachment?.file_path ? docKey(task.attachment_id, task.attachment) : null;
            if (!key) return false;
            if (seen.has(key)) return true;
            seen.add(key);
            return false;
        })
    );

    return (
        <div className="not-prose container mx-auto py-12 text-gray-800">
            <ProcessHeader title={publishedProcess.title} description={publishedProcess.description} />
            {steps.length > 0 && (
                <p className="mt-4 text-sm font-medium text-gray-500 tabular-nums">
                    {tp("steps_count", { count: steps.length })}
                    {seen.size > 0 && <> · {tp("documents_count", { count: seen.size })}</>}
                </p>
            )}

            {overview && (
                <figure className="mt-10 overflow-hidden rounded-2xl border border-golden-dark20 bg-white">
                    <img src={getImageUrl(overview, "large")} alt={tp("overview_alt")} className="mt-0 block h-auto w-full" />
                </figure>
            )}

            {blocks.length > 0 && (
                <div className="mt-14 space-y-14">
                    {blocks.map((block, i) => (
                        <ProcessBlockSection key={block.process_block_id ?? i} block={block} documents={blockShown[i]} />
                    ))}
                </div>
            )}

            {steps.length > 0 && (
                <section aria-labelledby="process-steps" className="mt-16 border-t border-golden-dark20 pt-12">
                    <h2 id="process-steps" className="text-2xl font-bold text-primary">
                        {tp("steps")}
                    </h2>
                    <div className="mt-8 grid gap-10 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-14">
                        <nav aria-label={tp("steps")} className="hidden lg:block">
                            <ol className="sticky top-28 space-y-1 border-l border-golden-dark20">
                                {steps.map((step, i) => (
                                    <li key={step.process_step_id ?? i}>
                                        <a
                                            href={`#${stepAnchor(i)}`}
                                            className="-ml-px flex gap-3 border-l-2 border-transparent py-1.5 pl-4 pr-2 text-sm leading-snug text-gray-600 transition-colors hover:border-golden-dark hover:text-primary focus-visible:border-golden-dark focus-visible:text-primary focus-visible:outline-none"
                                        >
                                            <span className="tabular-nums font-semibold text-golden-dark">{i + 1}</span>
                                            <span>{step.title}</span>
                                        </a>
                                    </li>
                                ))}
                            </ol>
                        </nav>
                        <ol className="min-w-0">
                            {steps.map((step, i) => (
                                <ProcessStepCard
                                    key={step.process_step_id ?? i}
                                    step={step}
                                    index={i}
                                    last={i === steps.length - 1}
                                    repeated={stepRepeats[i]}
                                />
                            ))}
                        </ol>
                    </div>
                </section>
            )}
        </div>
    );
}

/* The parts of the page, also shown one at a time by the admin editor. */

export function ProcessHeader({ title, description }: { title: string; description?: string | null }) {
    return (
        <header className="not-prose max-w-3xl">
            <h1 className="text-3xl font-bold leading-tight tracking-tight text-primary md:text-4xl text-balance">{title}</h1>
            <span className="mt-4 block h-1 w-16 rounded-full bg-golden-dark" aria-hidden />
            {description && <p className="mt-5 text-lg leading-relaxed text-gray-700">{description}</p>}
        </header>
    );
}

/**
 * The introduction block and its documents. `documents` lets the page drop files it already lists;
 * on its own (the admin preview) it shows all of the block's documents.
 */
export function ProcessBlockSection({ block, documents }: { block: ProcessBlock; documents?: ProcessBlock["attachments"] }) {
    const tp = useTranslations("petroleum_process");
    const docs = documents ?? (block.attachments ?? []).filter((a) => a.attachment?.file_path && !isImageAttachment(a.attachment));

    return (
        <section className="not-prose grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-14">
            <div className="min-w-0">
                <h2 className="text-2xl font-bold text-primary break-words">{block.title}</h2>
                {block.description && <p className="mt-3 max-w-[70ch] text-lg leading-relaxed text-gray-700">{block.description}</p>}
                {hasRealContent(block.content) && (
                    <div className={`${RICH} mt-4 max-w-[70ch] text-gray-700`} dangerouslySetInnerHTML={{ __html: block.content }} />
                )}
            </div>
            {docs.length > 0 && (
                <aside className="self-start rounded-2xl border border-golden-dark20 bg-golden-dark10 p-6">
                    <h3 className="text-sm font-semibold uppercase tracking-wide text-primary">{tp("documents")}</h3>
                    <ul className="mt-3 divide-y divide-golden-dark20">
                        {docs.map((doc, i) => (
                            <li key={doc.process_block_attachment_id ?? i}>
                                <DocumentRow attachment={doc.attachment} name={documentDisplayName(doc.label, doc.attachment?.file_name)} />
                            </li>
                        ))}
                    </ul>
                </aside>
            )}
        </section>
    );
}

/**
 * One step of the process: its number on the rail, what to do, and the documents for it.
 * `repeated[i]` marks a task whose document is already listed earlier on the page.
 */
export function ProcessStepCard({
    step,
    index = 0,
    last = true,
    repeated = [],
}: {
    step: ProcessStep;
    index?: number;
    last?: boolean;
    repeated?: boolean[];
}) {
    const tp = useTranslations("petroleum_process");
    const tasks = step.steps ?? [];
    const withFile = tasks.filter((_, i) => !repeated[i]);
    const textOnly = tasks.filter((_, i) => repeated[i]);

    return (
        <li id={stepAnchor(index)} className="not-prose relative grid scroll-mt-28 grid-cols-[2.75rem_minmax(0,1fr)] gap-x-5 list-none">
            <div className="relative flex justify-center">
                <span
                    className="relative z-10 flex h-11 w-11 items-center justify-center rounded-full bg-primary text-base font-bold text-white ring-4 ring-golden-dark20 tabular-nums"
                    aria-hidden
                >
                    {index + 1}
                </span>
                {!last && <span className="absolute top-12 bottom-0 w-0.5 bg-golden-dark30" aria-hidden />}
            </div>

            <div className={last ? "pb-2" : "pb-12"}>
                <p className="sr-only">{tp("step_n", { n: index + 1 })}</p>
                <h3 className="pt-2 text-xl font-bold leading-snug text-primary">{step.title}</h3>
                {step.description && <p className="mt-2 max-w-[70ch] leading-relaxed text-gray-700">{step.description}</p>}
                {hasRealContent(step.content) && (
                    <div
                        className={`${RICH} mt-4 max-w-[70ch] rounded-xl border border-golden-dark20 bg-golden-dark10 px-5 py-3 text-[15px] text-gray-700`}
                        dangerouslySetInnerHTML={{ __html: step.content }}
                    />
                )}

                {textOnly.length > 0 && (
                    <ul className="mt-4 max-w-2xl space-y-2">
                        {textOnly.map((task, i) => (
                            <li key={task.step_id ?? `t${i}`} className="flex gap-2.5 text-[15px] leading-snug text-gray-800">
                                <CircleCheck className="mt-0.5 h-[18px] w-[18px] shrink-0 text-golden-dark" aria-hidden />
                                {task.description}
                            </li>
                        ))}
                    </ul>
                )}

                {withFile.length > 0 && (
                    <ul className="mt-5 max-w-2xl divide-y divide-gray-200 overflow-hidden rounded-xl border border-gray-200 bg-white">
                        {withFile.map((task, i) => (
                            <li key={task.step_id ?? i}>
                                <DocumentRow attachment={task.attachment} name={task.description} framed />
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </li>
    );
}
