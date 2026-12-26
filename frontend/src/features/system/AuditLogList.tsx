"use client";

import { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Download, Loader2, RotateCcw, Search } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import {
    useGetAuditFilterOptionsQuery,
    useGetAuditLogQuery,
    useGetAuditLogsQuery,
    useGetAuditSummaryQuery,
    useLazyExportAuditLogsQuery,
    type AuditEntry,
    type AuditFilters,
} from "@/redux/api/auditLogApi";
import { ACTIONS, TONE_CLASS, actionInfo, browserName, describe, exactTime, fieldLabel, ipLabel, modelLabel, relativeTime, who } from "./auditFormat";

const selectClass =
    "h-9 w-full rounded-md border border-input bg-white px-2.5 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50";
const PAGE_SIZES = [10, 25, 50, 100];
const EMPTY: AuditFilters = { search: "", action: "", model: "", status: "", user_id: "", from: "", to: "" };

/* ------------------------------------------------------------------ */
/* Small parts                                                          */
/* ------------------------------------------------------------------ */

function ActionBadge({ action }: { action: string }) {
    const a = actionInfo(action);
    return <span className={`inline-flex whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold ${TONE_CLASS[a.tone]}`}>{a.label}</span>;
}

function Figure({ label, value, hint, alert }: { label: string; value: React.ReactNode; hint?: string; alert?: boolean }) {
    return (
        <div className="rounded-xl border border-[#E6E8EC] bg-white px-4 py-3">
            <p className="text-[13px] text-[#5B6672]">{label}</p>
            <p className={`mt-1 text-2xl font-bold tabular-nums ${alert ? "text-[#9B1C1C]" : "text-[#1C1F3F]"}`}>{value}</p>
            {hint && <p className="mt-0.5 text-xs text-[#5B6672]">{hint}</p>}
        </div>
    );
}

function Value({ v }: { v: unknown }) {
    if (v === null || v === undefined || v === "") return <span className="text-[#8A94A0]">empty</span>;
    if (v === "[hidden]") return <span className="italic text-[#5B6672]">hidden</span>;
    if (typeof v === "boolean") return <span>{v ? "Yes" : "No"}</span>;
    if (typeof v === "object") {
        const o = v as Record<string, unknown>;
        if (!Array.isArray(o) && ("en" in o || "am" in o) && Object.keys(o).every((k) => k === "en" || k === "am"))
            return (
                <span className="space-y-0.5">
                    <span className="block">{String(o.en ?? "")}</span>
                    {o.am ? <span className="block text-[#5B6672]" lang="am">{String(o.am)}</span> : null}
                </span>
            );
        return <pre className="max-h-48 overflow-auto whitespace-pre-wrap break-all rounded bg-[#F7F8FA] p-2 text-[11px] leading-snug">{JSON.stringify(v, null, 2)}</pre>;
    }
    return <span className="break-words">{String(v)}</span>;
}

function Detail({ id, onClose }: { id: string | null; onClose: () => void }) {
    const { data, isFetching } = useGetAuditLogQuery(id ?? "", { skip: !id });
    const e = id && data?.data.audit_id === id ? data.data : null;
    const person = e ? who(e) : null;
    const changes = useMemo(() => {
        if (!e) return [];
        const before = e.old_values ?? {};
        const after = e.new_values ?? {};
        const keys = Array.from(new Set([...Object.keys(after), ...Object.keys(before)]));
        return keys.map((k) => ({ key: k, before: before[k], after: after[k] }));
    }, [e]);

    return (
        <Sheet open={!!id} onOpenChange={(open) => !open && onClose()}>
            <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
                <SheetHeader className="border-b border-[#EEF0F3] pr-10">
                    <SheetTitle className="text-[#1C1F3F]">{e ? describe(e) : "Audit entry"}</SheetTitle>
                    <SheetDescription>{e ? exactTime(e.created_at) : "Loading…"}</SheetDescription>
                </SheetHeader>
                {!e ? (
                    <div className="flex justify-center py-16">{isFetching && <Loader2 className="h-6 w-6 animate-spin text-[#9A6B1F]" />}</div>
                ) : (
                    <div className="space-y-6 px-4 pb-8">
                        <dl className="grid grid-cols-[8.5rem_1fr] gap-x-3 gap-y-2.5 text-sm">
                            <dt className="text-[#5B6672]">Person</dt>
                            <dd>
                                <span className="font-semibold text-[#1F2933]">{person!.name}</span>
                                {person!.detail && <span className="block text-xs text-[#5B6672]">{person!.detail}</span>}
                            </dd>
                            <dt className="text-[#5B6672]">What</dt>
                            <dd className="flex flex-wrap items-center gap-2">
                                <ActionBadge action={e.action} />
                                {e.status !== "success" && <span className="text-xs font-semibold text-[#9B1C1C]">{e.status === "denied" ? "Refused" : "Failed"}</span>}
                            </dd>
                            <dt className="text-[#5B6672]">Item</dt>
                            <dd>
                                {modelLabel(e.model_name)}
                                {e.record_label && <span className="block font-medium text-[#1F2933]">{e.record_label}</span>}
                                {e.record_id && e.record_id !== "-" && <span className="block break-all font-mono text-[11px] text-[#8A94A0]">{e.record_id}</span>}
                            </dd>
                            <dt className="text-[#5B6672]">IP address</dt>
                            <dd>{ipLabel(e.ip_address) || <span className="text-[#8A94A0]">Not recorded</span>}</dd>
                            <dt className="text-[#5B6672]">Browser</dt>
                            <dd>
                                {browserName(e.user_agent) || <span className="text-[#8A94A0]">Not recorded</span>}
                                {e.user_agent && <span className="block break-all text-[11px] text-[#8A94A0]">{e.user_agent}</span>}
                            </dd>
                            <dt className="text-[#5B6672]">Request</dt>
                            <dd className="break-all font-mono text-xs">{e.method && e.path ? `${e.method} ${e.path}` : <span className="font-sans text-[#8A94A0]">Not recorded</span>}</dd>
                        </dl>

                        {changes.length > 0 && (
                            <section>
                                <h3 className="text-[15px] font-bold text-[#1C1F3F]">
                                    {e.action === "UPDATE" ? "What changed" : e.action === "DELETE" ? "What was deleted" : "What was added"}
                                </h3>
                                <div className="mt-2 overflow-hidden rounded-lg border border-[#E6E8EC]">
                                    <table className="w-full table-fixed text-sm">
                                        <thead className="bg-[#F7F8FA] text-left text-xs text-[#5B6672]">
                                            <tr>
                                                <th className="w-[30%] px-3 py-2 font-semibold">Field</th>
                                                {e.action === "UPDATE" ? (
                                                    <>
                                                        <th className="px-3 py-2 font-semibold">Before</th>
                                                        <th className="px-3 py-2 font-semibold">After</th>
                                                    </>
                                                ) : (
                                                    <th className="px-3 py-2 font-semibold">Value</th>
                                                )}
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {changes.map((c) => (
                                                <tr key={c.key} className="border-t border-[#EEF0F3] align-top">
                                                    <td className="px-3 py-2 font-medium text-[#1F2933]">{fieldLabel(c.key)}</td>
                                                    {e.action === "UPDATE" ? (
                                                        <>
                                                            <td className="bg-[#FDF6F5] px-3 py-2 text-[#5B2A22]">
                                                                <Value v={c.before} />
                                                            </td>
                                                            <td className="bg-[#F3FAF4] px-3 py-2 text-[#1E4D2B]">
                                                                <Value v={c.after} />
                                                            </td>
                                                        </>
                                                    ) : (
                                                        <td className="px-3 py-2">
                                                            <Value v={e.action === "DELETE" ? c.before : c.after} />
                                                        </td>
                                                    )}
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                                <p className="mt-2 text-xs text-[#5B6672]">Passwords and codes are never stored; a change to them shows as hidden.</p>
                            </section>
                        )}
                    </div>
                )}
            </SheetContent>
        </Sheet>
    );
}

/* ------------------------------------------------------------------ */
/* Screen                                                               */
/* ------------------------------------------------------------------ */

export default function AuditLogList() {
    const [filters, setFilters] = useState<AuditFilters>(EMPTY);
    const [searchText, setSearchText] = useState("");
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(25);
    const [openId, setOpenId] = useState<string | null>(null);

    // Search as you type, after a short pause.
    useEffect(() => {
        const t = setTimeout(() => {
            setFilters((f) => (f.search === searchText.trim() ? f : { ...f, search: searchText.trim() }));
            setPage(1);
        }, 300);
        return () => clearTimeout(t);
    }, [searchText]);

    const setFilter = (key: keyof AuditFilters, value: string) => {
        setFilters((f) => ({ ...f, [key]: value }));
        setPage(1);
    };
    const filtered = Object.entries(filters).some(([, v]) => !!v);

    const { data, isFetching, isError } = useGetAuditLogsQuery({ ...filters, page, limit });
    const { data: summary } = useGetAuditSummaryQuery();
    const { data: options } = useGetAuditFilterOptionsQuery();
    const [runExport, { isFetching: exporting }] = useLazyExportAuditLogsQuery();

    const logs = data?.data ?? [];
    const total = data?.totalCount ?? 0;
    const pages = Math.max(1, Math.ceil(total / limit));
    const s = summary?.data;
    const years = s ? Math.round(s.retentionDays / 365) : 2;

    const actionGroups = useMemo(() => {
        const present = new Set(options?.data.actions ?? []);
        Object.keys(ACTIONS).forEach((a) => ["CREATE", "UPDATE", "DELETE", "LOGIN", "LOGIN_FAILED", "LOGOUT", "ACCESS_DENIED"].includes(a) && present.add(a));
        const groups = new Map<string, { value: string; label: string }[]>();
        for (const a of present) {
            const info = actionInfo(a);
            if (!groups.has(info.group)) groups.set(info.group, []);
            groups.get(info.group)!.push({ value: a, label: info.label });
        }
        return Array.from(groups.entries());
    }, [options]);

    const download = async () => {
        try {
            const csv = await runExport(filters).unwrap();
            const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
            const a = document.createElement("a");
            a.href = url;
            a.download = `audit-log-${new Date().toISOString().slice(0, 10)}.csv`;
            a.click();
            URL.revokeObjectURL(url);
            toast.success(total > 10000 ? "Downloaded the newest 10,000 entries." : "Audit log downloaded.");
        } catch {
            toast.error("Could not download the audit log. Please try again.");
        }
    };

    return (
        <div className="space-y-5 p-4 md:p-6">
            {/* Title */}
            <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                    <h1 className="text-xl font-semibold text-[#232A5E]">Audit logs</h1>
                    <p className="max-w-2xl text-base text-gray-500">
                        Who changed what on the website, who signed in, and when. Entries can&apos;t be edited or deleted; they are removed automatically after {years} years.
                    </p>
                </div>
                <Button onClick={download} disabled={exporting || total === 0} variant="outline" className="text-[#7A5418]">
                    {exporting ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <Download className="mr-1 h-4 w-4" />}
                    {filtered ? "Download these entries (CSV)" : "Download CSV"}
                </Button>
            </div>

            {/* Figures */}
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <Figure label="Changes today" value={s?.changesToday ?? "–"} hint="Items added, updated or deleted" />
                <Figure label="Failed sign-ins" value={s?.failedSignInsWeek ?? "–"} hint="Last 7 days" alert={!!s?.failedSignInsWeek && s.failedSignInsWeek >= 10} />
                <Figure label="Refused access" value={s?.deniedWeek ?? "–"} hint="Last 7 days, missing permission" alert={!!s?.deniedWeek} />
                <div className="rounded-xl border border-[#E6E8EC] bg-white px-4 py-3">
                    <p className="text-[13px] text-[#5B6672]">Most changes, last 30 days</p>
                    {s?.mostActive.length ? (
                        <ol className="mt-1.5 space-y-0.5 text-sm">
                            {s.mostActive.map((u) => (
                                <li key={u.user_id} className="flex justify-between gap-2">
                                    <button type="button" className="truncate text-left font-medium text-[#1F2933] hover:underline" onClick={() => setFilter("user_id", u.user_id)}>
                                        {u.full_name}
                                    </button>
                                    <span className="tabular-nums text-[#5B6672]">{u.count}</span>
                                </li>
                            ))}
                        </ol>
                    ) : (
                        <p className="mt-1.5 text-sm text-[#8A94A0]">No changes yet</p>
                    )}
                </div>
            </div>

            {/* Filters */}
            <div className="rounded-xl border border-[#E6E8EC] bg-white p-3">
                <div className="flex flex-wrap items-center gap-3">
                    <label className="relative block min-w-0 flex-[2_1_16rem]">
                        <span className="sr-only">Search</span>
                        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" aria-hidden />
                        <Input value={searchText} onChange={(e) => setSearchText(e.target.value)} placeholder="Search items, people, emails, IP…" className="pl-9" />
                    </label>
                    <select aria-label="Person" className={`${selectClass} min-w-0 flex-[1_1_10rem]`} value={filters.user_id} onChange={(e) => setFilter("user_id", e.target.value)}>
                        <option value="">Everyone</option>
                        <option value="none">System and visitors</option>
                        {options?.data.users.map((u) => (
                            <option key={u.user_id} value={u.user_id}>
                                {u.full_name || u.email}
                            </option>
                        ))}
                    </select>
                    <select aria-label="Action" className={`${selectClass} min-w-0 flex-[1_1_10rem]`} value={filters.action} onChange={(e) => setFilter("action", e.target.value)}>
                        <option value="">All actions</option>
                        {actionGroups.map(([group, items]) => (
                            <optgroup key={group} label={group}>
                                {items.map((i) => (
                                    <option key={i.value} value={i.value}>
                                        {i.label}
                                    </option>
                                ))}
                            </optgroup>
                        ))}
                    </select>
                    <select aria-label="Item type" className={`${selectClass} min-w-0 flex-[1_1_10rem]`} value={filters.model} onChange={(e) => setFilter("model", e.target.value)}>
                        <option value="">All item types</option>
                        {(options?.data.models ?? [])
                            .map((m) => ({ m, label: modelLabel(m) }))
                            .sort((a, b) => a.label.localeCompare(b.label))
                            .map(({ m, label }) => (
                                <option key={m} value={m}>
                                    {label}
                                </option>
                            ))}
                    </select>
                    <select aria-label="Result" className={`${selectClass} min-w-0 flex-[1_1_8rem]`} value={filters.status} onChange={(e) => setFilter("status", e.target.value)}>
                        <option value="">Any result</option>
                        <option value="success">Succeeded</option>
                        <option value="failed">Failed</option>
                        <option value="denied">Refused</option>
                    </select>
                    <div className="flex min-w-0 flex-[1_1_20rem] items-center gap-1.5">
                        <Input type="date" aria-label="From date" className="min-w-0 flex-1" value={filters.from} max={filters.to || undefined} onChange={(e) => setFilter("from", e.target.value)} />
                        <span className="text-sm text-[#5B6672]">to</span>
                        <Input type="date" aria-label="To date" className="min-w-0 flex-1" value={filters.to} min={filters.from || undefined} onChange={(e) => setFilter("to", e.target.value)} />
                    </div>
                    <Button
                        type="button"
                        variant="ghost"
                        disabled={!filtered}
                        onClick={() => {
                            setFilters(EMPTY);
                            setSearchText("");
                            setPage(1);
                        }}
                        className="text-[#5B6672]"
                    >
                        <RotateCcw className="mr-1 h-4 w-4" /> Clear
                    </Button>
                </div>
            </div>

            {/* List */}
            <div className="overflow-hidden rounded-xl border border-[#E6E8EC] bg-white">
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[820px] text-sm">
                        <thead className="bg-[#F7F8FA] text-left text-xs text-[#5B6672]">
                            <tr>
                                <th className="w-[9.5rem] px-4 py-2.5 font-semibold">When</th>
                                <th className="w-[13rem] px-4 py-2.5 font-semibold">Person</th>
                                <th className="px-4 py-2.5 font-semibold">What happened</th>
                                <th className="w-[12rem] px-4 py-2.5 font-semibold">From</th>
                            </tr>
                        </thead>
                        <tbody>
                            {logs.map((e: AuditEntry) => {
                                const p = who(e);
                                return (
                                    <tr
                                        key={e.audit_id}
                                        tabIndex={0}
                                        onClick={() => setOpenId(e.audit_id)}
                                        onKeyDown={(k) => (k.key === "Enter" || k.key === " ") && (k.preventDefault(), setOpenId(e.audit_id))}
                                        aria-label={`${describe(e)}, ${p.name}. Open details`}
                                        className={`cursor-pointer border-t border-[#EEF0F3] align-top outline-none transition hover:bg-[#FAF6EC] focus-visible:bg-[#FAF6EC] focus-visible:shadow-[inset_3px_0_0_#9A6B1F] ${
                                            e.status !== "success" ? "bg-[#FFF8F7]" : ""
                                        }`}
                                    >
                                        <td className="px-4 py-3">
                                            <span className="block font-medium text-[#1F2933]" title={exactTime(e.created_at)}>
                                                {relativeTime(e.created_at)}
                                            </span>
                                            <span className="block text-xs text-[#8A94A0]">
                                                {new Date(e.created_at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3">
                                            <span className="block truncate font-semibold text-[#2E3679]">{p.name}</span>
                                            {p.detail && <span className="block truncate text-xs text-[#8A94A0]">{p.detail}</span>}
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="flex items-start gap-2">
                                                <ActionBadge action={e.action} />
                                                <span className="min-w-0 text-[#1F2933]">{describe(e)}</span>
                                            </div>
                                        </td>
                                        <td className="px-4 py-3 text-xs text-[#5B6672]">
                                            <span className="block">{ipLabel(e.ip_address) || "—"}</span>
                                            <span className="block truncate">{browserName(e.user_agent)}</span>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
                {isFetching && !logs.length && (
                    <div className="flex justify-center py-14">
                        <Loader2 className="h-6 w-6 animate-spin text-[#9A6B1F]" />
                    </div>
                )}
                {!isFetching && !logs.length && (
                    <p className="px-6 py-14 text-center text-[#5B6672]">
                        {isError ? "Could not load the audit log. Refresh to try again." : filtered ? "No entries match these filters. Clear them to see everything." : "Nothing has been logged yet."}
                    </p>
                )}

                {/* Pages */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EEF0F3] px-4 py-2.5 text-sm text-[#5B6672]">
                    <span>
                        {total ? `${((page - 1) * limit + 1).toLocaleString()}–${Math.min(page * limit, total).toLocaleString()} of ${total.toLocaleString()} entries` : "0 entries"}
                    </span>
                    <div className="flex items-center gap-2">
                        <label className="flex items-center gap-1.5">
                            Per page
                            <select
                                className="h-8 rounded-md border border-input bg-white px-1.5"
                                value={limit}
                                onChange={(e) => {
                                    setLimit(Number(e.target.value));
                                    setPage(1);
                                }}
                            >
                                {PAGE_SIZES.map((n) => (
                                    <option key={n}>{n}</option>
                                ))}
                            </select>
                        </label>
                        <Button variant="outline" size="icon" className="h-8 w-8" disabled={page <= 1} onClick={() => setPage(page - 1)} aria-label="Previous page">
                            <ChevronLeft className="h-4 w-4" />
                        </Button>
                        <span className="tabular-nums">
                            Page {page} of {pages}
                        </span>
                        <Button variant="outline" size="icon" className="h-8 w-8" disabled={page >= pages} onClick={() => setPage(page + 1)} aria-label="Next page">
                            <ChevronRight className="h-4 w-4" />
                        </Button>
                    </div>
                </div>
            </div>

            <Detail id={openId} onClose={() => setOpenId(null)} />
        </div>
    );
}
