import type { PetroleumRegulationProcess } from "@/redux/types/petroleumRegulationProcess";

/** A profile has no title of its own: it is named after its first regulation. */
export function regulationProfileName(p: Pick<PetroleumRegulationProcess, "regulations" | "directives">): string {
    const regs = (p.regulations ?? []).slice().sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    const first = regs[0]?.title?.trim();
    if (first) return regs.length > 1 ? `${first} + ${regs.length - 1} more` : first;
    const dir = p.directives?.[0]?.title?.trim();
    return dir ? `Directives: ${dir}` : "Untitled profile";
}
