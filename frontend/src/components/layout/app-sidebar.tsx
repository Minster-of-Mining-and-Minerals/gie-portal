"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  BookOpen,
  Briefcase,
  ClipboardList,
  Database,
  Drill,
  FileText,
  FlaskConical,
  Gem,
  Handshake,
  House,
  Info,
  Key,
  LayoutDashboard,
  Map as MapIcon,
  Menu,
  Mountain,
  Newspaper,
  PanelBottom,
  Heading,
  Phone,
  ScrollText,
  ShieldCheck,
  Tag,
  Users,
  type LucideIcon,
} from "lucide-react";

import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarSeparator,
} from "@/components/ui/sidebar";

import Image from "next/image";
import { hasDirectPermission } from "@/lib/permissions";
import { useGetUserRolesAndPermissionsQuery } from "@/redux/api/userApi";
import { findActiveRoute, routePermissions, SIDEBAR_SECTIONS } from "@/utils/routes";

/** Drop the locale prefix: "/en/admin/news" -> "/admin/news". */
const stripLocale = (pathname: string) => {
  const segments = pathname.split("/");
  if (segments.length > 1 && ["en", "am"].includes(segments[1])) {
    return "/" + segments.slice(2).join("/");
  }
  return pathname;
};

const ICONS: Record<string, LucideIcon> = {
  Activity,
  BookOpen,
  Briefcase,
  ClipboardList,
  Database,
  Drill,
  FileText,
  FlaskConical,
  Gem,
  Handshake,
  House,
  Info,
  Key,
  LayoutDashboard,
  MapIcon,
  Menu,
  Mountain,
  Newspaper,
  PanelBottom,
  Heading,
  Phone,
  ScrollText,
  ShieldCheck,
  Tag,
  Users,
};

/* ---------------- SIDEBAR ---------------- */
// Groups follow the public website's menus; each group lists its pages directly.
export function AppSidebar() {
  const pathname = stripLocale(usePathname());
  const { data: permissionData } = useGetUserRolesAndPermissionsQuery();
  const active = findActiveRoute(pathname);

  const sections = SIDEBAR_SECTIONS.map((section) => ({
    ...section,
    routes: routePermissions.filter(
      (route) =>
        route.section === section.id &&
        (!route.permissions || hasDirectPermission(permissionData?.permissions, route.permissions))
    ),
  })).filter((section) => section.routes.length > 0);

  return (
    <Sidebar collapsible="icon" variant="floating">
      {/* ---------- HEADER ---------- */}
      <SidebarHeader className="py-2">
        <SidebarMenu>
          <SidebarMenuItem>
            <Link href="/admin/dashboard" className="flex flex-col items-center">
              <Image
                src="/gie-logo.png"
                alt="Geological Institute of Ethiopia logo"
                width={56}
                height={56}
                className="mx-auto mb-1 rounded-xl"
              />
              <div className="grid flex-1 text-center gap-1 text-sm leading-tight group-data-[collapsible=icon]:opacity-0">
                <span className="truncate font-semibold text-golden-dark">
                  Geological Institute of Ethiopia
                </span>
                <span className="truncate text-golden-dark">
                  Portal Admin
                </span>
              </div>
            </Link>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      {/* ---------- CONTENT ---------- */}
      <SidebarContent className="hide-scrollbar gap-0 pb-3">
        {sections.map((section, index) => (
          <SidebarGroup
            key={section.id}
            className={`px-3 pb-0 ${index === 0 ? "pt-1" : "pt-3"} group-data-[collapsible=icon]:px-0 group-data-[collapsible=icon]:pt-1`}
          >
            {index > 0 && (
              <SidebarSeparator className="mb-2 hidden group-data-[collapsible=icon]:block" />
            )}
            <SidebarGroupLabel className="mb-0.5 h-6 px-3 text-[11px] font-semibold uppercase tracking-wider text-golden-dark">
              {section.label}
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu className="gap-0.5 group-data-[collapsible=icon]:items-center">
                {section.routes.map((route) => {
                  const Icon = (route.icon && ICONS[route.icon]) || FileText;
                  const isActive = active?.path === route.path;
                  return (
                    <SidebarMenuItem key={route.path} className="group-data-[collapsible=icon]:w-fit">
                      <SidebarMenuButton
                        asChild
                        isActive={isActive}
                        tooltip={route.label}
                        className="h-9 px-3 text-sm font-normal text-primary hover:bg-golden-dark20
                          group-data-[collapsible=icon]:px-2
                          group-data-[collapsible=icon]:justify-center
                          data-[active=true]:bg-golden-dark
                          data-[active=true]:font-medium
                          data-[active=true]:text-primary-foreground"
                      >
                        <Link
                          href={route.path}
                          aria-current={isActive ? "page" : undefined}
                          className="flex group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:items-center"
                        >
                          <Icon className="!size-[18px]" />
                          <span className="group-data-[collapsible=icon]:hidden">{route.label}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>
    </Sidebar>
  );
}
