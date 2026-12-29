// Admin sidebar: the menu, grouped like the public website, and the permissions each page needs.
export type PermissionKey = `${string}:${string}`;

export interface RouteConfig {
    path: string;
    label: string;
    icon?: string;
    permissions?: {
        anyPermissions?: PermissionKey[];
        allPermissions?: PermissionKey[];
        onlyPermissions?: PermissionKey[];
    };
    /** Sidebar group. */
    section: SidebarSectionId;
}

export type SidebarSectionId = "overview" | "pages" | "services" | "products" | "research" | "news" | "contact" | "administration";

/** Sidebar groups, in display order; they follow the public website's menus. */
export const SIDEBAR_SECTIONS: { id: SidebarSectionId; label: string }[] = [
    { id: "overview", label: "Overview" },
    { id: "pages", label: "Pages" },
    { id: "services", label: "Services" },
    { id: "products", label: "Products" },
    { id: "research", label: "Geological Research" },
    { id: "news", label: "News" },
    { id: "contact", label: "Contact & footer" },
    { id: "administration", label: "Administration" },
];

const SERVICE_PAGES = { anyPermissions: ["SERVICE_PAGES:READ"] as PermissionKey[] };

export const routePermissions: RouteConfig[] = [
    // Overview
    { path: "/admin/dashboard", label: "Dashboard", section: "overview", icon: "LayoutDashboard", permissions: { anyPermissions: ["DASHBOARD:VIEW"] } },

    // Pages
    { path: "/admin/hero-section", label: "Home page", section: "pages", icon: "House", permissions: { anyPermissions: ["HERO:READ"] } },
    { path: "/admin/about", label: "About", section: "pages", icon: "Info", permissions: { anyPermissions: ["ABOUT:READ"] } },
    { path: "/admin/page-headers", label: "Page headers", section: "pages", icon: "Heading", permissions: { anyPermissions: ["PAGE_HEADERS:READ"] } },

    // Services: one editor per service page
    { path: "/admin/service-pages/drilling", label: "Drilling", section: "services", icon: "Drill", permissions: SERVICE_PAGES },
    { path: "/admin/service-pages/laboratory", label: "Laboratory", section: "services", icon: "FlaskConical", permissions: SERVICE_PAGES },
    { path: "/admin/service-pages/geoscience-data", label: "Geoscience Data", section: "services", icon: "Database", permissions: SERVICE_PAGES },
    { path: "/admin/service-pages/consultancy", label: "Consultancy", section: "services", icon: "Handshake", permissions: SERVICE_PAGES },

    // Products
    { path: "/admin/publications", label: "Publications", section: "products", icon: "BookOpen", permissions: { anyPermissions: ["PUBLICATIONS:READ"] } },
    { path: "/admin/maps", label: "Geological Maps", section: "products", icon: "MapIcon", permissions: { anyPermissions: ["MAPS:READ"] } },
    { path: "/admin/reports", label: "Reports", section: "products", icon: "ScrollText", permissions: { anyPermissions: ["REPORTS:READ"] } },

    // Geological Research
    { path: "/admin/research-pages/mineral-exploration", label: "Mineral Exploration", section: "research", icon: "Gem", permissions: SERVICE_PAGES },
    { path: "/admin/research-pages/geophysics", label: "Geophysics", section: "research", icon: "Activity", permissions: SERVICE_PAGES },
    { path: "/admin/research-pages/geochemistry", label: "Geochemistry", section: "research", icon: "FlaskConical", permissions: SERVICE_PAGES },
    { path: "/admin/research-pages/engineering-geology-geohazards", label: "Engineering Geology & Geohazards", section: "research", icon: "Mountain", permissions: SERVICE_PAGES },

    // News
    { path: "/admin/news", label: "Articles", section: "news", icon: "Newspaper", permissions: { anyPermissions: ["NEWS:READ"] } },
    { path: "/admin/news/tags", label: "Tags", section: "news", icon: "Tag", permissions: { anyPermissions: ["TAGS:READ"] } },

    // Contact & footer
    { path: "/admin/contacts", label: "Contact page & messages", section: "contact", icon: "Phone", permissions: { anyPermissions: ["CONTACT:READ"] } },
    { path: "/admin/tenders", label: "Tenders", section: "contact", icon: "FileText", permissions: { anyPermissions: ["TENDERS:READ"] } },
    { path: "/admin/vacancies", label: "Vacancies", section: "contact", icon: "Briefcase", permissions: { anyPermissions: ["VACANCIES:READ"] } },
    { path: "/admin/footer", label: "Footer", section: "contact", icon: "PanelBottom", permissions: { anyPermissions: ["FOOTER:READ"] } },

    // Administration
    { path: "/admin/users", label: "User accounts", section: "administration", icon: "Users", permissions: { anyPermissions: ["USERS:READ"] } },
    { path: "/admin/users/roles", label: "Roles", section: "administration", icon: "ShieldCheck", permissions: { anyPermissions: ["ROLES:READ"] } },
    { path: "/admin/users/permissions", label: "Permissions", section: "administration", icon: "Key", permissions: { anyPermissions: ["PERMISSIONS:READ"] } },
    { path: "/admin/system/audit-logs", label: "Audit logs", section: "administration", icon: "ClipboardList", permissions: { anyPermissions: ["AUDIT_LOGS:READ"] } },
    { path: "/admin/system/routes", label: "Navbar menu", section: "administration", icon: "Menu" },
];

/**
 * The menu item for a pathname: the one with the longest path that the pathname equals or sits under,
 * so "/admin/users/roles/new" picks "Roles", not "User accounts".
 */
export function findActiveRoute(pathname: string) {
    let best: RouteConfig | undefined;
    for (const r of routePermissions) {
        if ((pathname === r.path || pathname.startsWith(r.path + "/")) && (!best || r.path.length > best.path.length)) best = r;
    }
    return best;
}

/** Permissions for a page path, if it is in the menu. */
export function getPermissionsForPath(path: string) {
    return routePermissions.find((r) => r.path === path)?.permissions;
}
