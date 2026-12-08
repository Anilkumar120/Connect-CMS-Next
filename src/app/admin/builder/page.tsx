import Link from "next/link";
import {
  PanelsTopLeft, LayoutTemplate, FileText, Newspaper, Archive, PanelTop,
  PanelBottom, Palette, SlidersHorizontal, ArrowUpRight, Sparkles,
  Layers3, Settings2,
} from "lucide-react";
import styles from "./BuilderDashboard.module.css";

const quickActions = [
  { title: "Design a Page", description: "Open the page manager and edit any page with the visual Builder.", href: "/admin/pages", icon: FileText },
  { title: "Design a Post", description: "Create and edit blog layouts with the same widget and style system.", href: "/admin/posts", icon: Newspaper },
  { title: "Theme Builder", description: "Manage global Header and Footer layouts.", href: "/admin/appearance", icon: PanelsTopLeft },
  { title: "Global Styles", description: "Manage shared colors and typography tokens for the whole site.", href: "/admin/builder/global-styles", icon: Palette },
];

const designAreas = [
  { title: "Header", description: "Logo, navigation, buttons, responsive layout and sticky behavior.", href: "/admin/appearance/header-builder", icon: PanelTop },
  { title: "Footer", description: "Footer columns, menus, copyright and widgets.", href: "/admin/appearance/footer-builder", icon: PanelBottom },
  { title: "Single Templates", description: "Reusable designs for individual posts and content entries.", href: "/admin/builder/templates/single", icon: LayoutTemplate },
  { title: "Archive Templates", description: "Reusable archive and listing layouts.", href: "/admin/builder/templates/archive", icon: Archive },
];

const builderCapabilities = [
  { title: "Visual Canvas", detail: "Drag, drop, select and edit widgets with a responsive viewport.", icon: PanelsTopLeft },
  { title: "Content · Style · Advanced", detail: "Widget content, typography, colors, backgrounds, spacing and advanced properties.", icon: SlidersHorizontal },
  { title: "Global Design Tokens", detail: "Shared colors and fonts that can be referenced across Builder documents.", icon: Palette },
  { title: "Reusable Layouts", detail: "Templates, structure navigation, history, import and export.", icon: Layers3 },
];

export default function BuilderDashboardPage() {
  return (
    <main className={styles.page}>
      <header className={styles.hero}>
        <div className={styles.heroContent}>
          <span className={styles.eyebrow}><Sparkles size={13} /> CONNECT BUILDER WORKSPACE</span>
          <h1>Website Builder</h1>
          <p>Design pages, templates and your site theme from one visual workspace.</p>
          <div className={styles.heroActions}>
            <Link href="/admin/pages" className={styles.primaryAction}>Open Page Manager <ArrowUpRight size={15} /></Link>
            <Link href="/admin/builder/global-styles" className={styles.secondaryAction}>Global Design System</Link>
          </div>
        </div>
        <div className={styles.heroArt} aria-hidden="true"><div className={styles.artToolbar}><i/><i/><i/></div><div className={styles.artSide}><b/><b/><b/><b/></div><div className={styles.artCanvas}><div/><strong/><span/><span/><div className={styles.artButton}/></div></div>
      </header>

      <section className={styles.section}>
        <div className={styles.sectionHeading}><div><h2>Quick Access</h2><p>Go directly to the area you want to design.</p></div></div>
        <div className={styles.quickGrid}>
          {quickActions.map((item) => { const Icon = item.icon; return <Link className={styles.quickCard} href={item.href} key={item.title}><span className={styles.quickIcon}><Icon size={19}/></span><span className={styles.cardText}><strong>{item.title}</strong><small>{item.description}</small></span><ArrowUpRight size={16} className={styles.arrow}/></Link>; })}
        </div>
      </section>

      <section className={styles.section}>
        <div className={styles.sectionHeading}><div><h2>Theme & Templates</h2><p>Control the reusable parts of the website.</p></div></div>
        <div className={styles.designGrid}>
          {designAreas.map((item) => { const Icon = item.icon; return <Link className={styles.designCard} href={item.href} key={item.title}><span><Icon size={20}/></span><strong>{item.title}</strong><p>{item.description}</p><em>Open workspace <ArrowUpRight size={13}/></em></Link>; })}
          <Link className={styles.designCard} href="/admin/builder/global-styles"><span><Palette size={20}/></span><strong>Global Design System</strong><p>Shared color palette and font tokens for all Builder documents.</p><em>Manage tokens <ArrowUpRight size={13}/></em></Link>
          <Link className={styles.designCard} href="/admin/settings"><span><Settings2 size={20}/></span><strong>Site Settings</strong><p>Configure the wider CMS and site options.</p><em>Open settings <ArrowUpRight size={13}/></em></Link>
        </div>
      </section>

      <section className={styles.capabilitySection}>
        <div className={styles.sectionHeading}><div><h2>Builder Workspace</h2><p>Core tools currently available in the visual editor.</p></div></div>
        <div className={styles.capabilityGrid}>{builderCapabilities.map((item) => { const Icon = item.icon; return <div className={styles.capability} key={item.title}><Icon size={18}/><div><strong>{item.title}</strong><p>{item.detail}</p></div></div>; })}</div>
      </section>
    </main>
  );
}
