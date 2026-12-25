import InteractiveGrid from '../../ui/interactive-grid'
import { Link } from '@/i18n/navigation'

export type PageHeaderCrumb = { label: string; href?: string }
export type PageHeaderTab = { label: string; href: string; active?: boolean }

type PageHeaderProps = {
    title: string
    /** Optional: the tabbed section pages leave it out. */
    icon?: React.ReactNode
    description: string
    /** Optional breadcrumb above the icon. The last crumb is the current page. */
    breadcrumb?: PageHeaderCrumb[]
    /** Optional folder tabs on the header's bottom edge, joined to a bg-slate-50 content area below. */
    tabs?: PageHeaderTab[]
    tabsLabel?: string
}

const HeaderBody = ({ title, icon, description, align = 'center' }: Pick<PageHeaderProps, 'title' | 'icon' | 'description'> & { align?: 'center' | 'left' }) => (
    <div className={`flex mt-10 mb-10 flex-col justify-center gap-4 ${align === 'left' ? 'items-start' : 'items-center px-4'}`}>
        {/* Icon */}
        {icon ? (
            <span className="font-bold border rounded-xl border-[rgba(228,180,83,0.45)] bg-[rgba(57,35,20,0.6)] text-golden-classic w-[72px] h-[72px] flex items-center justify-center text-3xl sm:text-4xl md:text-5xl">
                {icon}
            </span>
        ) : null}

        {/* Title */}
        {/* Title in the logo's cream, with a short gold bar like the home page section headings */}
        <div className={`flex flex-col gap-3 ${align === 'left' ? 'items-start' : 'items-center'}`}>
            <h1 className={`text-2xl md:text-3xl lg:text-5xl font-bold text-[#FAF4EA] ${align === 'left' ? 'text-left' : 'text-center'}`}>
                {title}
            </h1>
            <span aria-hidden="true" className="h-1 w-20 rounded-full bg-golden-classic" />
        </div>

        {/* Description, in warm sand */}
        <p className={`text-sm md:text-lg lg:text-xl text-[#E8D9C0] max-w-3xl ${align === 'left' ? 'text-left' : 'text-center'}`}>
            {description}
        </p>
    </div>
)

const PageHeader = ({ title, icon, description, breadcrumb, tabs, tabsLabel }: PageHeaderProps) => {
    // Plain header, unchanged for every page that passes no breadcrumb or tabs
    if (!breadcrumb?.length && !tabs?.length) {
        return (
            <InteractiveGrid>
                <HeaderBody title={title} icon={icon} description={description} />
            </InteractiveGrid>
        )
    }

    return (
        <InteractiveGrid contentClassName="self-stretch py-0 pt-10 md:pt-12">
            <div className="flex flex-1 flex-col w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                {breadcrumb?.length ? (
                    <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-x-2 text-xs md:text-sm text-[#CDB894]">
                        {breadcrumb.map((crumb, i) => {
                            const isLast = i === breadcrumb.length - 1
                            return (
                                <span key={`${crumb.label}-${i}`} className="flex items-center gap-x-2">
                                    {isLast || !crumb.href ? (
                                        <span className={isLast ? 'text-golden-classic' : undefined} aria-current={isLast ? 'page' : undefined}>
                                            {crumb.label}
                                        </span>
                                    ) : (
                                        <Link href={crumb.href} className="hover:text-golden-classic transition-colors">
                                            {crumb.label}
                                        </Link>
                                    )}
                                    {!isLast && <span aria-hidden="true">/</span>}
                                </span>
                            )
                        })}
                    </nav>
                ) : null}

                <div className="flex flex-1 flex-col justify-center">
                    <HeaderBody title={title} icon={icon} description={description} align="left" />
                </div>

                {tabs?.length ? (
                    <nav
                        aria-label={tabsLabel ?? title}
                        className="flex gap-1 overflow-x-auto [&::-webkit-scrollbar]:hidden [scrollbar-width:none]"
                    >
                        {tabs.map((tab) => (
                            <Link
                                key={tab.href}
                                href={tab.href}
                                aria-current={tab.active ? 'page' : undefined}
                                className={`shrink-0 whitespace-nowrap rounded-t-lg px-4 md:px-5 py-3 text-sm transition-colors ${
                                    tab.active
                                        ? 'bg-slate-50 text-golden-dark font-semibold border-t-2 border-golden-dark'
                                        : 'text-[#D9C7A6] hover:text-golden-classic hover:bg-white/5'
                                }`}
                            >
                                {tab.label}
                            </Link>
                        ))}
                    </nav>
                ) : null}
            </div>
        </InteractiveGrid>
    )
}

export default PageHeader
