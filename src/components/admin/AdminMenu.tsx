import {
  LayoutDashboard, FileText, Newspaper, Images, PanelsTopLeft, Search,
  Menu as MenuIcon, Users, Settings, Database, ClipboardList, CreditCard,
  Palette, MessageSquare, ContactRound,
} from "lucide-react";

export const adminMenu = [
  { title: "Dashboard", href: "/admin", icon: LayoutDashboard },
  { section: "CONTENT" },
  { title: "Pages", href: "/admin/pages", icon: FileText },
  { title: "Posts", href: "/admin/posts", icon: Newspaper },
  { title: "Media Library", href: "/admin/media", icon: Images },
  { title: "Menus", href: "/admin/menus", icon: MenuIcon },
  { section: "BUILDER & DESIGN" },
  { title: "Site Builder", href: "/admin/builder", icon: PanelsTopLeft },
  { title: "Global Styles", href: "/admin/builder/global-styles", icon: Palette },
  { title: "Templates", href: "/admin/builder/templates/single", icon: PanelsTopLeft },
  { title: "Theme Builder", href: "/admin/appearance", icon: Palette },
  { section: "MANAGEMENT" },
  { title: "SEO Manager", href: "/admin/seo", icon: Search },
  { title: "Comments", href: "/admin/comments", icon: MessageSquare },
  { title: "Forms & Leads", href: "/admin/forms", icon: ClipboardList },
  { title: "Broadband Subscribers", href: "/admin/broadband-subscribers", icon: ContactRound },
  { title: "Payments", href: "/admin/payments", icon: CreditCard },
  { title: "Users & Roles", href: "/admin/users", icon: Users },
  { section: "SYSTEM" },
  { title: "Database", href: "/admin/database", icon: Database },
  { title: "Settings", href: "/admin/settings", icon: Settings },
] as const;
