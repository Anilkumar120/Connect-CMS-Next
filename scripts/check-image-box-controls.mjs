import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(process.argv[2] || process.cwd());
const read = (relative) => fs.readFileSync(path.join(root, relative), 'utf8');
const admin = read('src/components/admin/UniversalBuilder.tsx');
const publicRenderer = read('src/components/public/PublicBuilderDocument.tsx');
const failures = [];
const requireText = (source, token, label) => {
  if (!source.includes(token)) failures.push(label);
};

requireText(admin, 'node.type === "image-box" && (', 'Image Box Content controls are missing.');
requireText(admin, 'onClick={() => void openMediaLibrary("widget")}', 'Image Box Media Library action is missing.');
requireText(admin, 'onClick={() => openImageUpload("widget")}', 'Image Box upload action is missing.');
requireText(admin, 'onClick={() => clearProps("image", "src", "mediaId")}', 'Image Box remove-image action is missing.');
requireText(admin, 'label="Image URL"', 'Image Box Image URL field is missing.');
requireText(admin, 'label="Alternative Text"', 'Image Box alt-text field is missing.');
requireText(admin, 'defaultOpen={node.type === "image-box"}', 'Image Box typography panel is not opened by default.');
requireText(admin, 'imageBoxTextTarget === "title"', 'Image Box Title/Description target selector is missing.');
requireText(admin, 'imageBoxDescription', 'Image Box Description typography storage is missing.');
requireText(admin, 'const applyFontToken = (currentTypography: BuilderTypography)', 'Image Box font-token updater is missing.');
requireText(admin, 'imageBoxTextStyleKey,', 'Image Box Global Font Token does not use the selected text style key.');
requireText(admin, 'imageBoxTextStyle(imageBoxDescriptionStyle)', 'Canvas Description typography rendering is missing.');
requireText(publicRenderer, 'const src = imageUrl(props.image || props.src);', 'Public Image Box renderer does not preserve image/src compatibility.');
requireText(publicRenderer, 'addImageBoxTextStyles("description", style.imageBoxDescription, false);', 'Public Description typography rendering is missing.');

if (failures.length) {
  console.error('Image Box audit failed:');
  for (const failure of failures) console.error(` - ${failure}`);
  process.exit(1);
}
console.log('Image Box audit passed: upload, media library, alt text, description typography, font token, canvas/public rendering and legacy image fallback are present.');
