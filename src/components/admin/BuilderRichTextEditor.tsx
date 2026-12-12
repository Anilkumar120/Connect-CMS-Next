"use client";

import { useSyncExternalStore } from "react";
import { Editor } from "@tinymce/tinymce-react";
import type { Editor as TinyMCEEditor } from "tinymce";

type Props = {
  value: string;
  onChange: (value: string) => void;
  height?: number;
  minHeight?: number;
  placeholder?: string;
  enableDynamicContent?: boolean;
};

const dynamicFields = [
  { source: "current.title", label: "Current Content: Title" },
  { source: "current.slug", label: "Current Content: Slug" },
  { source: "current.url", label: "Current Content: URL" },
  { source: "current.description", label: "Current Content: Description" },
  { source: "current.excerpt", label: "Current Content: Excerpt" },
  { source: "current.publishedAt", label: "Current Content: Publish Date" },
  { source: "current.authorName", label: "Current Content: Author Name" },
  { source: "current.authorBio", label: "Current Content: Author Bio" },
  { source: "current.categories", label: "Current Content: Categories" },
] as const;

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[character];
  });
}

function insertDynamicTag(
  editor: TinyMCEEditor,
  source: string,
  label: string,
  fieldName?: string,
  fallback?: string,
) {
  const fieldAttribute = fieldName
    ? ` data-builder-field="${escapeHtml(fieldName)}"`
    : "";
  const fallbackAttribute =
    fallback !== undefined
      ? ` data-builder-fallback="${escapeHtml(fallback)}"`
      : "";

  editor.insertContent(
    `<span class="builder-dynamic-tag" data-builder-dynamic="${source}"${fieldAttribute}${fallbackAttribute} contenteditable="false">${escapeHtml(label)}</span>&nbsp;`,
  );
}

export default function BuilderRichTextEditor({ value, onChange, height = 300, minHeight = 220, placeholder, enableDynamicContent = true }: Props) {
  const mounted = useSyncExternalStore(
    () => () => undefined,
    () => true,
    () => false,
  );

  if (!mounted) {
    return (
      <textarea
        rows={8}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-label="Rich text content"
        placeholder={placeholder}
        style={{ width: "100%", minHeight, boxSizing: "border-box" }}
      />
    );
  }

  return (
    <div style={{ width: "100%", minWidth: 0 }}>
      <Editor
        tinymceScriptSrc="/tinymce/tinymce.min.js"
        licenseKey="gpl"
        value={value}
        onEditorChange={onChange}
        init={{
          height,
          min_height: minHeight,
          menubar: "edit view insert format table tools",
          branding: false,
          promotion: false,
          plugins: [
            "advlist", "autolink", "lists", "link", "image", "charmap",
            "preview", "anchor", "searchreplace", "visualblocks", "code",
            "fullscreen", "insertdatetime", "media", "table", "wordcount",
            "help", "nonbreaking", "emoticons",
          ],
          placeholder,
          toolbar: [
            `undo redo | blocks | ${enableDynamicContent ? "dynamiccontent | " : ""}fontfamily fontsize | bold italic underline strikethrough | forecolor backcolor`,
            "alignleft aligncenter alignright alignjustify | bullist numlist outdent indent | link image media table insertHorizontalRule",
            "removeformat | visualblocks code fullscreen",
          ].join(" | "),
          extended_valid_elements:
            "span[class|data-builder-dynamic|data-builder-field|data-builder-fallback|contenteditable]",
          setup: (editor) => {
            editor.ui.registry.addButton("insertHorizontalRule", {
              text: "Horizontal line",
              tooltip: "Insert horizontal line",
              onAction: () => editor.insertContent("<hr />"),
            });
            if (enableDynamicContent) editor.ui.registry.addMenuButton("dynamiccontent", {
              text: "Dynamic",
              fetch: (callback) => {
                callback([
                  ...dynamicFields.map(({ source, label }) => ({
                    type: "menuitem" as const,
                    text: label,
                    onAction: () => insertDynamicTag(editor, source, label),
                  })),
                  { type: "separator" as const },
                  {
                    type: "menuitem" as const,
                    text: "Custom Field...",
                    onAction: () => {
                      editor.windowManager.open<{
                        fieldName: string;
                        fallback: string;
                      }>({
                        title: "Insert Dynamic Custom Field",
                        body: {
                          type: "panel",
                          items: [
                            {
                              type: "input",
                              name: "fieldName",
                              label: "Custom Field Key",
                              placeholder: "e.g. plan_speed",
                            },
                            {
                              type: "input",
                              name: "fallback",
                              label: "Fallback Text",
                              placeholder: "Optional",
                            },
                          ],
                        },
                        buttons: [
                          { type: "cancel", text: "Cancel" },
                          {
                            type: "submit",
                            text: "Insert",
                            primary: true,
                          },
                        ],
                        onSubmit: (api) => {
                          const { fieldName, fallback } = api.getData();
                          const key = fieldName.trim();
                          if (!key || key.length > 128) {
                            api.focus("fieldName");
                            return;
                          }

                          insertDynamicTag(
                            editor,
                            "custom.field",
                            `Custom Field: ${key}`,
                            key,
                            fallback,
                          );
                          api.close();
                        },
                      });
                    },
                  },
                ]);
              },
            });
          },
          block_formats: "Paragraph=p; Heading 1=h1; Heading 2=h2; Heading 3=h3; Heading 4=h4; Heading 5=h5; Heading 6=h6; Preformatted=pre; Blockquote=blockquote",
          toolbar_mode: "sliding",
          resize: true,
          statusbar: true,
          elementpath: true,
          paste_data_images: true,
          automatic_uploads: true,
          images_upload_handler: async (blobInfo) => {
            const formData = new FormData();
            formData.append("file", blobInfo.blob(), blobInfo.filename());
            const response = await fetch("/api/admin/pages/upload", {
              method: "POST",
              body: formData,
            });
            const result = await response.json();
            if (!response.ok || !result.success || !result.image) {
              throw new Error(result.message || "Image upload failed.");
            }
            return result.image as string;
          },
          content_style: `
            body { font-family: Arial, Helvetica, sans-serif; font-size: 16px; line-height: 1.65; color: #263445; padding: 12px; }
            img, video { max-width: 100%; height: auto; }
            table { border-collapse: collapse; width: 100%; }
            td, th { border: 1px solid #cbd5e1; padding: 6px 8px; }
            a { color: #1765b3; }
            .builder-dynamic-tag { display: inline-block; padding: 1px 5px; border: 1px solid #bfdbfe; border-radius: 4px; background: #eff6ff; color: #1d4ed8; font-size: 0.9em; }
          `,
          skin: "oxide",
          content_css: "default",
          convert_urls: false,
          relative_urls: false,
          remove_script_host: false,
        }}
      />
    </div>
  );
}
