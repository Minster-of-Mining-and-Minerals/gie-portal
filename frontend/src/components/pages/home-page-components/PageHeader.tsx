import type { CSSProperties, ReactNode } from 'react'
import { useLocale } from 'next-intl'
import { Link } from '@/i18n/navigation'
import { HEADER_IMAGES } from '@/lib/page-header-images'

export type PageHeaderCrumb = { label: string; href?: string }
export type PageHeaderTab = { label: string; href: string; active?: boolean }

type PageHeaderProps = {
    title: string
    /** Kept for older pages; the photo-title header doesn't show an icon. */
    icon?: ReactNode
    description: string
    /** Breadcrumb; the last crumb is the current page. Without one, "Home / <title>" is shown. */
    breadcrumb?: PageHeaderCrumb[]
    /** The other pages of this section, shown as slash-separated links. */
    tabs?: PageHeaderTab[]
    tabsLabel?: string
    /** Photo that shows through the title. Defaults to a GIE canyon photo. */
    image?: string
    /** Brown wash over the photo (0–1) so pale photos still read as letters. */
    imageTint?: number
}

const ETHIOPIC = /[\u1200-\u137F]/

/**
 * Title size that fits the content column: one line when it fits at a large size,
 * otherwise the title wraps and is sized so its longest word fits.
 * Amharic titles stay solid: the Ethiopic font has no extra-bold weight, and its thin strokes
 * don't show enough of the photo to read.
 */
function titleStyle(title: string, image: string, tint: number): CSSProperties {
    const ethiopic = ETHIOPIC.test(title)
    const charW = ethiopic ? 0.9 : 0.56
    const words = title.split(/\s+/).filter(Boolean)
    const longest = Math.max(...words.map((w) => w.length), 1)
    const column = 'min(100vw, 1280px) - 64px'
    const oneLine = 1216 / (title.length * charW) >= 110
    const fontSize = oneLine
        ? `clamp(40px, calc((${column}) / ${(title.length * charW).toFixed(2)}), ${ethiopic ? 120 : 190}px)`
        : `clamp(32px, calc((${column}) / ${(longest * (charW + 0.06)).toFixed(2)}), ${title.length > 40 ? 64 : 110}px)`
    if (ethiopic) return { fontSize }
    const wash = `rgba(57,35,20,${tint})`
    return {
        fontSize,
        backgroundImage: `linear-gradient(${wash}, ${wash}), url("${image.replace(/"/g, '%22')}")`,
    }
}

const PageHeader = ({ title, description, breadcrumb, tabs, tabsLabel, image, imageTint = 0.22 }: PageHeaderProps) => {
    const lang = useLocale()
    const crumbs: PageHeaderCrumb[] = breadcrumb?.length
        ? breadcrumb
        : [{ label: lang === 'am' ? 'መነሻ' : 'Home', href: '/' }, { label: title }]

    // Footer-brown wash (option K): medium earth tint at the top fading to light sand.
    // The breadcrumb is one shade darker so it stays readable on the darker top.
    return (
        <section aria-labelledby="page-title" className="w-full bg-[linear-gradient(180deg,hsl(25_32%_78%),hsl(28_38%_91%))]">
            <div className="mx-auto max-w-7xl px-5 pb-8 pt-8 sm:px-8 md:pb-10 md:pt-11">
                <nav aria-label="Breadcrumb" className="gie-rise flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-700 md:text-sm">
                    {crumbs.map((crumb, i) => {
                        const isLast = i === crumbs.length - 1
                        return (
                            <span key={`${crumb.label}-${i}`} className="flex items-center gap-x-2">
                                {isLast || !crumb.href ? (
                                    <span className={isLast ? 'font-semibold text-[#6B4710]' : undefined} aria-current={isLast ? 'page' : undefined}>
                                        {crumb.label}
                                    </span>
                                ) : (
                                    <Link href={crumb.href} className="transition-colors hover:text-[#6B4710]">
                                        {crumb.label}
                                    </Link>
                                )}
                                {!isLast && <span aria-hidden="true" className="text-slate-500">/</span>}
                            </span>
                        )
                    })}
                </nav>

                {/* The photo shows through the letters (falls back to plain earth-brown text) */}
                <h1
                    id="page-title"
                    className={`${ETHIOPIC.test(title) ? '' : 'gie-photo-title'} gie-rise mt-5 w-fit max-w-full font-extrabold leading-none tracking-[-0.035em] text-earth-dark [overflow-wrap:break-word] md:mt-6`}
                    style={titleStyle(title, image || HEADER_IMAGES.default, imageTint)}
                >
                    {title}
                </h1>

                {(description || tabs?.length) ? (
                    <div className="gie-rise gie-rise-late mt-5 flex flex-col gap-4 border-t border-[hsl(25_22%_72%)] pt-5 md:mt-6 md:flex-row md:flex-wrap md:items-end md:justify-between md:gap-x-12 md:pt-6">
                        {description ? (
                            <p className="max-w-xl text-base leading-relaxed text-slate-700 md:text-lg lg:text-[19px]">{description}</p>
                        ) : <span />}

                        {tabs?.length ? (
                            <nav aria-label={tabsLabel ?? title} className="flex max-w-2xl flex-wrap items-center gap-x-3 gap-y-2 text-sm md:justify-end md:text-[15px]">
                                {tabs.map((tab, i) => (
                                    <span key={tab.href} className="flex items-center gap-x-3">
                                        <Link
                                            href={tab.href}
                                            aria-current={tab.active ? 'page' : undefined}
                                            className={`whitespace-nowrap rounded-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-golden-dark focus-visible:ring-offset-2 ${
                                                tab.active
                                                    ? 'font-bold text-earth-dark underline decoration-golden-classic decoration-[3px] underline-offset-[6px]'
                                                    : 'text-slate-600 hover:text-golden-dark'
                                            }`}
                                        >
                                            {tab.label}
                                        </Link>
                                        {i < tabs.length - 1 && <span aria-hidden="true" className="text-slate-300">/</span>}
                                    </span>
                                ))}
                            </nav>
                        ) : null}
                    </div>
                ) : null}
            </div>
        </section>
    )
}

export default PageHeader
