
import type { BuilderWidgetDefinition } from "./types";

export const BUILDER_WIDGETS: BuilderWidgetDefinition[] = [
  // Layout
  {
    type: "section",
    label: "Section",
    description: "Full width page section",
    category: "Layout",
    icon: "PanelsTopLeft",
    defaultProps: {
      contentWidth: "boxed",
      containerWidth: "1200px",
      htmlTag: "section",
    },
    supportsChildren: true,
  },
  {
    type: "inner-section",
    label: "Inner Section",
    description: "Legacy Elementor-compatible nested section container",
    category: "Layout",
    icon: "Columns3",
    defaultProps: { contentWidth: "100%", htmlTag: "div", direction: "row" },
    supportsChildren: true,
  },
  {
    type: "container",
    label: "Container",
    description: "Flexible flexbox container",
    category: "Layout",
    icon: "Square",
    defaultProps: {
      contentWidth: "100%",
      direction: "column",
      htmlTag: "div",
    },
    supportsChildren: true,
  },
  {
    type: "row",
    label: "Row",
    description: "Horizontal flexbox row",
    category: "Layout",
    icon: "Rows3",
    defaultProps: {
      direction: "row",
      htmlTag: "div",
    },
    supportsChildren: true,
  },
  {
    type: "column",
    label: "Column",
    description: "Column inside a layout",
    category: "Layout",
    icon: "Columns3",
    defaultProps: {
      htmlTag: "div",
    },
    supportsChildren: true,
  },
  {
    type: "grid",
    label: "Grid",
    description: "CSS grid layout",
    category: "Layout",
    icon: "Grid3X3",
    defaultProps: {
      columns: 3,
      htmlTag: "div",
    },
    supportsChildren: true,
  },

  // Basic
  {
    type: "heading",
    label: "Heading",
    description: "H1 to H6 heading",
    category: "Basic",
    icon: "Heading",
    defaultProps: {
      text: "Your Heading",
      level: "h2",
    },
  },
  {
    type: "text",
    label: "Text Editor",
    description: "Text and paragraph content",
    category: "Basic",
    icon: "AlignLeft",
    defaultProps: {
      content: "Add your text here.",
      dropCap: false,
      dropCapView: "default",
      dropCapPrimaryColor: "#3984e8",
      dropCapSecondaryColor: "#ffffff",
      dropCapSize: "5px",
      dropCapSpace: "10px",
      dropCapBorderRadius: "0%",
      dropCapBorderTop: "0px",
      dropCapBorderRight: "0px",
      dropCapBorderBottom: "0px",
      dropCapBorderLeft: "0px",
      dropCapTextShadow: "",
      dropCapFontFamily: "",
      dropCapFontSize: "3.5em",
      dropCapFontWeight: "700",
      dropCapFontStyle: "normal",
      dropCapLineHeight: "0.8",
      dropCapTextTransform: "none",
      dropCapTextDecoration: "none",
      textColumns: "",
      textColumnGap: "20px",
      paragraphSpacing: "16px",
    },
  },
  {
    type: "button",
    label: "Button",
    description: "Button with URL and icon",
    category: "Basic",
    icon: "MousePointerClick",
    defaultProps: {
      text: "Click Here",
      url: "#",
      target: "_self",
      icon: "",
      iconPosition: "before",
    },
  },
  {
    type: "image",
    label: "Image",
    description: "Image from Media Library",
    category: "Basic",
    icon: "Image",
    defaultProps: {
      src: "",
      alt: "",
      title: "",
      objectFit: "cover",
      alignment: "left",
      caption: "",
      link: "",
      linkTarget: "_self",
    },
  },
  {
    type: "icon",
    label: "Icon",
    description: "Display an icon",
    category: "Basic",
    icon: "Smile",
    defaultProps: {
      name: "star",
      symbol: "★",
      size: 24,
      color: "#0c2f55",
      link: "",
      linkTarget: "_self",
    },
  },
  {
    type: "icon-box",
    label: "Icon Box",
    description: "Icon, title and description",
    category: "Basic",
    icon: "PanelsTopLeft",
    defaultProps: {
      symbol: "★",
      title: "Feature Title",
      description: "Feature description",
      iconPosition: "top",
      titleTag: "h3",
      linkType: "normal",
      link: "",
      linkTarget: "_self",
      contentAlignment: "center",
    },
  },
  {
    type: "icon-list",
    label: "Icon List",
    description: "A list of items with an icon, label and optional link",
    category: "Basic",
    icon: "ListChecks",
    defaultProps: {
      items: [
        { id: "icon-list-1", text: "First list item", iconName: "Check", url: "" },
        { id: "icon-list-2", text: "Second list item", iconName: "Check", url: "" },
      ],
      iconSize: 16,
      iconColor: "#3984e8",
      itemSpacing: "12px",
      iconPosition: "left",
      divider: false,
    },
  },
  {
    type: "image-box",
    label: "Image Box",
    description: "Image, title and description",
    category: "Basic",
    icon: "Images",
    defaultProps: {
      image: "",
      title: "Image Box Title",
      description: "Image description",
      imagePosition: "top",
      imageAlignment: "center",
      contentAlignment: "center",
      titleTag: "h3",
      caption: "",
      linkType: "normal",
      link: "",
      dynamicLink: "current-page",
      linkTarget: "_self",
    },
  },
  {
    type: "divider",
    label: "Divider",
    description: "Horizontal separator",
    category: "Basic",
    icon: "Minus",
    defaultProps: {
      style: "solid",
      color: "#e2e8f0",
      thickness: "1px",
      weight: "1px",
      width: "100%",
      align: "center",
      look: "line",
      text: "Divider",
      htmlTag: "span",
      iconName: "Star",
      gap: "15px",
      textSpacing: "12px",
      textAlign: "center",
      textFontFamily: "",
      textFontSize: "",
      textFontWeight: "",
      textFontStyle: "normal",
      textLineHeight: "",
      textLetterSpacing: "",
      textTransform: "none",
      textDecoration: "none",
      textStrokeWidth: "0px",
      textStrokeColor: "#334155",
      textShadow: "",
      iconView: "default",
      iconSize: "16px",
      iconPadding: "0px",
      iconPrimaryColor: "#334155",
      iconSecondaryColor: "#ffffff",
      iconAlign: "center",
      iconSpacing: "12px",
      iconRotate: "0deg",
      iconBorderWidth: "0px",
      iconBorderRadius: "0px",
    },
  },
  {
    type: "spacer",
    label: "Spacer",
    description: "Add empty space",
    category: "Basic",
    icon: "MoveVertical",
    defaultProps: {
      height: "40px",
    },
  },
  {
    type: "counter",
    label: "Counter",
    description: "Number counter",
    category: "Basic",
    icon: "Hash",
    defaultProps: {
      start: 0,
      end: 100,
      prefix: "",
      suffix: "",
      title: "Cool Number",
      titleTag: "div",
      duration: 2000,
      thousandSeparator: true,
      thousandSeparatorChar: "",
    },
  },
  {
    type: "progress",
    label: "Progress Bar",
    description: "Percentage progress bar",
    category: "Basic",
    icon: "ChartNoAxesColumnIncreasing",
    defaultProps: {
      title: "Progress",
      percentage: 75,
      titleTag: "span",
      titleDisplay: true,
      progressType: "",
      displayPercentage: true,
      innerText: "Web Designer",
      titleColor: "#0c2f55",
      percentageColor: "#ffffff",
      barBackgroundColor: "#e2e8f0",
      barHeight: "9px",
      barBorderRadius: "20px",
    },
  },
  {
    type: "rating",
    label: "Rating",
    description: "Display star rating",
    category: "Basic",
    icon: "Star",
    defaultProps: {
      rating: 5,
      maxRating: 5,
      ratingIcon: "star",
      iconSize: "16px",
      iconGap: "0px",
      iconColor: "#f5a623",
      iconUnmarkedColor: "#d3d3d3",
      iconAlignment: "left",
    },
  },

  // Media
  {
    type: "video",
    label: "Video",
    description: "Hosted or external video",
    category: "Media",
    icon: "Video",
    defaultProps: {      source: "auto",
      url: "",
      poster: "",
      startTime: "",
      endTime: "",
      autoplay: false,
      playOnMobile: false,
      muted: false,
      loop: false,
      controls: true,
      captions: false,
      captionsUrl: "",
      captionsLanguage: "en",
      captionsLabel: "Captions",
      privacyMode: false,
      lazyLoad: true,
      suggestedVideos: "any",
      modestBranding: false,
      showTitle: true,
      showPortrait: true,
      showByline: true,
      showInfo: true,
      showLogo: true,
      controlsColor: "#3984e8",
      downloadButton: true,
      preload: "metadata",
      imageOverlay: false,
      playIcon: true,
      lightbox: false,
      buttonStyle: "icon",
      playIconName: "Play",
      playButtonText: "Play Video",
      activeGlow: true,
      glowAnimationType: "ripple",
      aspectRatio: "16:9",
      objectFit: "cover",
      overlayColor: "#000000",
      overlayOpacity: 0.28,
      playIconColor: "#ffffff",
      playIconSize: "64px",},
  },
  {
    type: "audio",
    label: "Audio",
    description: "Audio player",
    category: "Media",
    icon: "Music",
    defaultProps: {      source: "self-hosted",
      url: "",
      mediaId: "",
      title: "",
      controls: true,
      autoplay: false,
      loop: false,
      preload: "metadata",},
  },
  {
    type: "lottie",
    label: "Lottie Animation",
    description: "Lottie JSON animation",
    category: "Media",
    icon: "Waves",
    defaultProps: {
      url: "",
      loop: true,
      autoplay: true,
      speed: 1,
      mode: "forward",
    },
  },
  {
    type: "image-carousel",
    label: "Image Carousel",
    description: "Image slider",
    category: "Media",
    icon: "GalleryHorizontal",
    defaultProps: {
      images: [],
      slidesPerView: 1,
      autoplay: false,
      autoplayDelay: 3000,
      loop: true,
      navigation: true,
      pagination: true,
    },
  },
  {
    type: "media-carousel",
    label: "Media Carousel",
    description: "Image and video carousel",
    category: "Media",
    icon: "Images",
    defaultProps: {
      items: [],
      slidesPerView: 1,
      autoplay: false,
      navigation: true,
      pagination: true,
    },
  },
  {
    type: "slides",
    label: "Banner Slider",
    description: "Hero banner slider with rich text and buttons",
    category: "Media",
    icon: "GalleryVertical",
    defaultProps: {
      slides: [],
      autoplay: true,
      autoplayDelay: 5000,
      transition: "slide",
      navigation: true,
      pagination: true,
      imageEffect: "none",
    },
  },

  // Site
  {
    type: "menu",
    label: "Navigation Menu",
    description: "Saved CMS navigation menu",
    category: "Site",
    icon: "Menu",
    defaultProps: {
      menuLocation: "HEADER",
      orientation: "horizontal",
      dropdown: true,
      mobileBreakpoint: 767,
      mobileToggle: true,
      items: [],
    },
  },
  {
    type: "site-logo",
    label: "Site Logo",
    description: "Website logo",
    category: "Site",
    icon: "GalleryHorizontal",
    defaultProps: {
      src: "",
      alt: "Connect Broadband",
      width: "180px",
      link: "/",
    },
  },
  {
    type: "site-title",
    label: "Site Title",
    description: "Website title",
    category: "Site",
    icon: "Type",
    defaultProps: {
      text: "CONNECT BROADBAND",
      link: "/",
    },
  },
  {
    type: "breadcrumbs",
    label: "Breadcrumbs",
    description: "Page breadcrumbs",
    category: "Site",
    icon: "Route",
    defaultProps: {
      separator: "/",
      showHome: true,
    },
  },
  {
    type: "search-form",
    label: "Search Form",
    description: "Search pages and posts",
    category: "Site",
    icon: "Search",
    defaultProps: {
      placeholder: "Search...",
      buttonText: "Search",
      showButton: true,
    },
  },
  {
    type: "social-icons",
    label: "Social Icons",
    description: "Social profile links",
    category: "Site",
    icon: "Share2",
    defaultProps: {
      icons: [],
      shape: "circle",
      target: "_blank",
      useBrandColors: true,
      iconBackground: "transparent",
      hoverIconColor: "#ffffff",
      hoverBackgroundColor: "#0c2f55",
    },
  },
  {
    type: "google-maps",
    label: "Google Maps",
    description: "Map embed",
    category: "Site",
    icon: "MapPin",
    defaultProps: {
      address: "",
      zoom: 14,
      height: "350px",
    },
  },

  // Dynamic
  {
    type: "posts",
    label: "Posts",
    description: "Display queried posts",
    category: "Dynamic",
    icon: "Newspaper",
    defaultProps: {
      count: 6,
      columns: 3,
      orderBy: "date",
      order: "desc",
      category: "",
      showImage: true,
      showTitle: true,
      showExcerpt: true,
      showDate: true,
      showAuthor: false,
      showReadMore: true,
    },
  },
  {
    type: "loop-grid",
    label: "Loop Grid",
    description: "Dynamic post grid",
    category: "Dynamic",
    icon: "Grid3X3",
    defaultProps: {
      postType: "post",
      count: 6,
      columns: 3,
      pagination: false,
      querySource: "latest",
    },
  },
  {
    type: "post-tabs",
    label: "Post Tabs",
    description: "Show posts in category tabs",
    category: "Dynamic",
    icon: "PanelTop",
    defaultProps: {
      postType: "post",
      tabs: [
        { id: "post-tab-latest", title: "Latest", categorySlug: "" },
        { id: "post-tab-updates", title: "Updates", categorySlug: "updates" },
      ],
      count: 4,
      columns: 2,
      orderBy: "date",
      order: "desc",
      showImage: true,
      showTitle: true,
      showExcerpt: true,
      showDate: true,
      showReadMore: true,
    },
  },
  {
    type: "loop-carousel",
    label: "Loop Carousel",
    description: "Dynamic post carousel",
    category: "Dynamic",
    icon: "GalleryHorizontal",
    defaultProps: {
      postType: "post",
      count: 6,
      slidesPerView: 3,
      autoplay: false,
      navigation: true,
    },
  },
  {
    type: "post-title",
    label: "Post Title",
    description: "Current post title",
    category: "Dynamic",
    icon: "FileText",
    defaultProps: {
      htmlTag: "h1",
    },
  },
  {
    type: "post-content",
    label: "Post Content",
    description: "Current post content",
    category: "Dynamic",
    icon: "AlignJustify",
    defaultProps: {},
  },
  {
    type: "post-excerpt",
    label: "Post Excerpt",
    description: "Current post excerpt",
    category: "Dynamic",
    icon: "Text",
    defaultProps: {
      length: 30,
    },
  },
  {
    type: "featured-image",
    label: "Featured Image",
    description: "Current post featured image",
    category: "Dynamic",
    icon: "Image",
    defaultProps: {
      objectFit: "cover",
    },
  },
  {
    type: "post-info",
    label: "Post Info",
    description: "Post date, author and categories",
    category: "Dynamic",
    icon: "Info",
    defaultProps: {
      showDate: true,
      showAuthor: true,
      showCategories: true,
      showComments: false,
    },
  },
  {
    type: "author-box",
    label: "Author Box",
    description: "Post author information",
    category: "Dynamic",
    icon: "User",
    defaultProps: {
      showImage: true,
      showName: true,
      showBio: true,
    },
  },
  {
    type: "post-navigation",
    label: "Post Navigation",
    description: "Previous and next post",
    category: "Dynamic",
    icon: "ArrowLeftRight",
    defaultProps: {
      showPrevious: true,
      showNext: true,
    },
  },
  {
    type: "archive-title",
    label: "Archive Title",
    description: "Current archive title",
    category: "Dynamic",
    icon: "Heading",
    defaultProps: {},
  },
  {
    type: "archive-description",
    label: "Archive Description",
    description: "Current archive description",
    category: "Dynamic",
    icon: "AlignLeft",
    defaultProps: {},
  },
  {
    type: "pagination",
    label: "Pagination",
    description: "Post list pagination",
    category: "Dynamic",
    icon: "ChevronsRight",
    defaultProps: {
      previousText: "Previous",
      nextText: "Next",
    },
  },

  // Interactive
  {
    type: "accordion",
    label: "Accordion",
    description: "Expandable accordion",
    category: "Interactive",
    icon: "ListCollapse",
    defaultProps: {
      items: [
        {
          id: "accordion-1",
          title: "Accordion Title",
          content: "Accordion content goes here.",
        },
      ],
      allowMultiple: false,
      firstOpen: false,
    },
  },
  {
    type: "toggle",
    label: "Toggle",
    description: "Expandable toggle",
    category: "Interactive",
    icon: "ChevronsUpDown",
    defaultProps: {
      title: "Toggle Title",
      content: "Toggle content goes here.",
      open: false,
    },
  },
  {
    type: "tabs",
    label: "Tabs",
    description: "Tabbed content",
    category: "Interactive",
    icon: "PanelsTopLeft",
    defaultProps: {
      tabs: [
        {
          id: "tab-1",
          title: "Tab 1",
          content: "Tab content goes here.",
        },
        {
          id: "tab-2",
          title: "Tab 2",
          content: "Tab content goes here.",
        },
      ],
      orientation: "horizontal",
    },
  },
  {
    type: "testimonial",
    label: "Testimonial",
    description: "Customer testimonial",
    category: "Interactive",
    icon: "MessageSquareQuote",
    defaultProps: {
      quote: "Write a customer testimonial here.",
      name: "Customer Name",
      role: "",
      image: "",
      rating: 5,
    },
  },
  {
    type: "call-to-action",
    label: "Call To Action",
    description: "Promotional CTA panel",
    category: "Interactive",
    icon: "Megaphone",
    defaultProps: {
      title: "Ready to get started?",
      description: "Contact us today.",
      buttonText: "Contact Us",
      buttonUrl: "/contact",
    },
  },
  {
    type: "flip-box",
    label: "Flip Box",
    description: "Front and back content box",
    category: "Interactive",
    icon: "FlipHorizontal",
    defaultProps: {
      frontTitle: "Front Title",
      frontDescription: "Front description",
      backTitle: "Back Title",
      backDescription: "Back description",
      backButtonText: "Learn More",
      backButtonUrl: "#",
    },
  },
  {
    type: "countdown",
    label: "Countdown",
    description: "Countdown timer",
    category: "Interactive",
    icon: "Timer",
    defaultProps: {
      date: "",
      showDays: true,
      showHours: true,
      showMinutes: true,
      showSeconds: true,
    },
  },
  {
    type: "animated-headline",
    label: "Animated Headline",
    description: "Animated text headline",
    category: "Interactive",
    icon: "Sparkles",
    defaultProps: {
      beforeText: "We provide",
      animatedText: ["Fast", "Reliable", "Modern"],
      afterText: "Broadband",
      animation: "typing",
    },
  },
  {
    type: "share-buttons",
    label: "Share Buttons",
    description: "Social sharing buttons",
    category: "Interactive",
    icon: "Share",
    defaultProps: {
      networks: [
        "facebook",
        "x",
        "linkedin",
        "whatsapp",
      ],
      showLabels: false,
    },
  },

  // Marketing
  {
    type: "price-table",
    label: "Price Table",
    description: "Pricing plan",
    category: "Marketing",
    icon: "CreditCard",
    defaultProps: {
      title: "Basic Plan",
      price: "499",
      currency: "₹",
      period: "month",
      features: [],
      buttonText: "Choose Plan",
      buttonUrl: "#",
      featured: false,
      cardBackground: "#ffffff",
      cardBorderColor: "#dbe3ed",
      titleColor: "#0c2f55",
      priceColor: "#3984e8",
      buttonBackground: "#0c2f55",
      buttonColor: "#ffffff",
    },
  },
  {
    type: "price-list",
    label: "Price List",
    description: "Service price list",
    category: "Marketing",
    icon: "List",
    defaultProps: {
      items: [],
    },
  },

  // Forms
  {
    type: "form",
    label: "Form",
    description: "Embed a published form with real submissions",
    category: "Forms",
    icon: "ClipboardList",
    defaultProps: { formId: "" },
  },
  {
    type: "lead-generation-form",
    label: "New Connection Form",
    description: "Connect Broadband new-connection lead form",
    category: "Forms",
    icon: "ContactRound",
    defaultProps: {},
  },
  {
    type: "login-form",
    label: "Login Form",
    description: "User login form",
    category: "Forms",
    icon: "LogIn",
    defaultProps: {
      usernameLabel: "Username or Email",
      passwordLabel: "Password",
      submitText: "Log In",
      rememberMe: true,
    },
  },

  // Developer
  {
    type: "html",
    label: "HTML",
    description: "Custom HTML content",
    category: "Developer",
    icon: "Code",
    defaultProps: {
      html: "",
    },
  },
  {
    type: "shortcode",
    label: "Shortcode",
    description: "Registered CMS shortcode",
    category: "Developer",
    icon: "Braces",
    defaultProps: {
      shortcode: "",
    },
  },

  // Elementor core widgets that were absent from the Connect widget palette.
  {
    type: "alert",
    label: "Alert",
    description: "Dismissible notice with type, title and message",
    category: "Basic",
    icon: "BellRing",
    defaultProps: {
      title: "This is an Alert",
      message: "I am a description. Click the edit button to change this text.",
      alertType: "info",
      dismissible: true,
      dismissIcon: "X",
    },
  },
  {
    type: "image-gallery",
    label: "Image Gallery",
    description: "Responsive image gallery with links and captions",
    category: "Media",
    icon: "Images",
    defaultProps: { images: [], columns: 3, gap: "10px", imageRatio: "auto", linkTo: "none", lightbox: true, caption: false },
  },
  {
    type: "menu-anchor",
    label: "Menu Anchor",
    description: "Create a page anchor target for navigation links",
    category: "Site",
    icon: "Anchor",
    defaultProps: { anchorId: "section-anchor" },
  },
  {
    type: "read-more",
    label: "Read More",
    description: "A link that jumps to the full content or a chosen URL",
    category: "Dynamic",
    icon: "BookOpenText",
    defaultProps: { text: "Read More", url: "#more", target: "_self" },
  },
  {
    type: "star-rating",
    label: "Star Rating",
    description: "Display a numeric or fractional star score",
    category: "Basic",
    icon: "Star",
    defaultProps: { rating: 4.5, maxRating: 5, starSize: "20px", starColor: "#f59e0b", emptyColor: "#dbe3ed", showValue: false },
  },
  {
    type: "sidebar",
    label: "Sidebar",
    description: "A reusable sidebar area containing nested Builder elements",
    category: "Layout",
    icon: "PanelRight",
    defaultProps: { title: "Sidebar", htmlTag: "aside", contentWidth: "100%" },
    supportsChildren: true,
  },

];

// Keep the palette aligned with the Elementor-style widget library while
// retaining internal/legacy node types for existing saved documents.
// These are deliberately not offered as addable widgets:
// - row / column: internal layout helpers; new layouts use Container / Grid.
// - sidebar: project-specific nested slot, not the WordPress Sidebar widget.
// - star-rating: duplicate of the supported Rating widget.
const BUILDER_INTERNAL_WIDGET_TYPES = new Set([
  "row",
  "column",
  "sidebar",
  "star-rating",
]);

export const BUILDER_PALETTE_WIDGETS = BUILDER_WIDGETS.filter(
  (widget) => !BUILDER_INTERNAL_WIDGET_TYPES.has(widget.type),
);

export const BUILDER_WIDGET_CATEGORIES = Array.from(
  new Set(BUILDER_PALETTE_WIDGETS.map((widget) => widget.category)),
);

export function getBuilderWidget(
  type: string,
): BuilderWidgetDefinition | undefined {
  return BUILDER_WIDGETS.find((widget) => widget.type === type);
}

export function getBuilderWidgetsByCategory(
  category: string,
): BuilderWidgetDefinition[] {
  return BUILDER_PALETTE_WIDGETS.filter(
    (widget) => widget.category === category,
  );
}

export function getBuilderProgressColor(type: unknown): string {
  switch (type) {
    case "info":
      return "#23a3d8";
    case "success":
      return "#4caf50";
    case "warning":
      return "#ffba00";
    case "danger":
      return "#dc3545";
    default:
      return "#3984e8";
  }
}

export function formatBuilderCounterNumber(
  value: unknown,
  useSeparator: boolean,
  separator: string,
): string {
  const number = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(number)) return "0";

  const formatted = new Intl.NumberFormat("en-US", {
    useGrouping: useSeparator,
    maximumFractionDigits: 20,
  }).format(number);
  return useSeparator ? formatted.replace(/,/g, separator || ",") : formatted;
}

export function getBuilderAlertColors(type: unknown): {
  color: string;
  background: string;
  border: string;
} {
  switch (type) {
    case "success":
      return { color: "#166534", background: "#f0fdf4", border: "#86efac" };
    case "warning":
      return { color: "#92400e", background: "#fffbeb", border: "#fcd34d" };
    case "danger":
      return { color: "#991b1b", background: "#fef2f2", border: "#fca5a5" };
    default:
      return { color: "#1e40af", background: "#eff6ff", border: "#93c5fd" };
  }
}
