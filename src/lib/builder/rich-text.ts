import sanitizeHtml from "sanitize-html";

/** Shared allow-list for HTML authored in Builder rich-text controls. */
export function sanitizeBuilderRichText(value: unknown): string {
  const html = typeof value === "string" ? value : value == null ? "" : String(value);
  return sanitizeHtml(html, {
    allowedTags: [
      ...sanitizeHtml.defaults.allowedTags,
      "h1", "h2", "h3", "h4", "h5", "h6",
      "img", "figure", "figcaption", "table", "thead", "tbody", "tr", "th", "td",
      "hr", "span", "video", "source", "iframe", "pre", "code",
    ],
    allowedAttributes: {
      ...sanitizeHtml.defaults.allowedAttributes,
      "*": ["class", "style", "title", "dir", "lang"],
      a: ["href", "name", "target", "rel", "title", "class", "style"],
      img: ["src", "alt", "title", "width", "height", "loading", "class", "style"],
      span: ["class", "style", "title", "dir", "lang", "data-builder-dynamic", "data-builder-field", "data-builder-fallback", "contenteditable"],
      table: ["class", "style", "summary"],
      th: ["colspan", "rowspan", "scope", "class", "style"],
      td: ["colspan", "rowspan", "class", "style"],
      iframe: ["src", "width", "height", "title", "allow", "allowfullscreen", "frameborder", "loading", "referrerpolicy", "class", "style"],
      video: ["src", "controls", "width", "height", "poster", "preload", "muted", "loop", "class", "style"],
      source: ["src", "type"],
    },
    allowedStyles: {
      "*": {
        color: [/^(#[0-9a-f]{3,8}|rgba?\([\d\s.,%]+\)|hsla?\([\d\s.,%deg]+\)|[a-z]{3,24}|transparent)$/i],
        "background-color": [/^(#[0-9a-f]{3,8}|rgba?\([\d\s.,%]+\)|hsla?\([\d\s.,%deg]+\)|[a-z]{3,24}|transparent)$/i],
        "text-align": [/^(left|right|center|justify)$/i],
        "font-size": [/^\d+(?:\.\d+)?(?:px|pt|em|rem|%)$/i],
        "font-family": [/^[\w\s,'"-]{1,120}$/],
        "font-weight": [/^(normal|bold|[1-9]00)$/i],
        "font-style": [/^(normal|italic|oblique)$/i],
        "text-decoration": [/^(none|underline|line-through|overline)$/i],
        "line-height": [/^\d+(?:\.\d+)?(?:px|em|rem|%)?$/i],
        "vertical-align": [/^(baseline|sub|super|top|middle|bottom)$/i],
        "margin-left": [/^-?\d+(?:\.\d+)?(?:px|pt|em|rem|%)$/i],
        "margin-right": [/^-?\d+(?:\.\d+)?(?:px|pt|em|rem|%)$/i],
        "padding-left": [/^\d+(?:\.\d+)?(?:px|pt|em|rem|%)$/i],
        "list-style-type": [/^(disc|circle|square|decimal|lower-alpha|upper-alpha|lower-roman|upper-roman|none)$/i],
      },
    },
    allowedSchemes: ["http", "https", "mailto", "tel"],
    allowedIframeHostnames: ["www.youtube.com", "www.youtube-nocookie.com", "player.vimeo.com"],
    allowProtocolRelative: false,
  });
}
