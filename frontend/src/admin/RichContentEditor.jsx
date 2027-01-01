import { useEffect, useId, useRef, useState } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import { Extension, Node as TiptapNode } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import { FontSize, TextStyle } from "@tiptap/extension-text-style";
import Color from "@tiptap/extension-color";
import FontFamily from "@tiptap/extension-font-family";
import Highlight from "@tiptap/extension-highlight";
import Underline from "@tiptap/extension-underline";
import TextAlign from "@tiptap/extension-text-align";
import Link from "@tiptap/extension-link";
import { Table } from "@tiptap/extension-table";
import TableRow from "@tiptap/extension-table-row";
import TableHeader from "@tiptap/extension-table-header";
import TableCell from "@tiptap/extension-table-cell";
import Subscript from "@tiptap/extension-subscript";
import Superscript from "@tiptap/extension-superscript";
import { getPageAppearanceStyle, preparePageAssetUrl, preparePageHtml, storePageHtml } from "../pageContent";
import { PageImage, PageShape, PageTextBox } from "./pageObjects";
import "../components/EditableContentSections.css";
import "./RichContentEditor.css";

const fontFamilies = [
  ["Arial, sans-serif", "Arial"],
  ["Georgia, serif", "Georgia"],
  ["'Courier New', monospace", "Courier New"],
  ["system-ui, sans-serif", "System"],
];

const fontSizes = ["12px", "14px", "16px", "18px", "24px", "32px"];
const allowedLineHeights = ["1", "1.15", "1.5", "2", "2.5", "3"];
const allowedIndentLevels = [0, 1, 2, 3, 4, 5, 6];

const ParagraphFormat = Extension.create({
  name: "paragraphFormat",
  addGlobalAttributes() {
    return [{
      types: ["paragraph", "heading"],
      attributes: {
        lineHeight: {
          default: null,
          parseHTML: (element) => allowedLineHeights.includes(element.style.lineHeight) ? element.style.lineHeight : null,
          renderHTML: (attributes) => attributes.lineHeight ? { style: `line-height: ${attributes.lineHeight}` } : {},
        },
        indent: {
          default: 0,
          parseHTML: (element) => {
            const margin = Number.parseInt(element.style.marginLeft, 10);
            return Number.isFinite(margin) && margin % 24 === 0 && allowedIndentLevels.includes(margin / 24) ? margin / 24 : 0;
          },
          renderHTML: (attributes) => attributes.indent ? { style: `margin-left: ${attributes.indent * 24}px` } : {},
        },
      },
    }];
  },
});

const PageBreak = TiptapNode.create({
  name: "pageBreak",
  group: "block",
  atom: true,
  parseHTML: () => [{ tag: "hr.page-break", priority: 1000 }],
  renderHTML: () => ["hr", { class: "page-break" }],
});

function ToolbarButton({ label, active, onClick, children, disabled }) {
  return <button
    type="button"
    className={active ? "rich-editor-tool active" : "rich-editor-tool"}
    aria-label={label}
    aria-pressed={active === undefined ? undefined : active}
    title={label}
    disabled={disabled}
    onClick={onClick}
  >{children}</button>;
}

function AlignmentIcon({ alignment }) {
  const widths = alignment === "justify" ? [14, 14, 14, 14] : [14, 10, 7, 12];
  return <svg className="rich-editor-alignment-icon" viewBox="0 0 16 16" aria-hidden="true">
    {widths.map((width, index) => {
      const x = alignment === "center" ? (16 - width) / 2 : alignment === "right" ? 16 - width : 1;
      return <rect key={index} x={x} y={2 + index * 3.5} width={width} height="1.5" rx=".75" />;
    })}
  </svg>;
}

function handleCanvasTab(view, event) {
  if (event.key !== "Tab") return false;
  const { state } = view;
  const { $from } = state.selection;
  if (["codeBlock", "pageTextBox"].includes($from.parent.type.name)) {
    event.preventDefault();
    view.dispatch(state.tr.insertText($from.parent.type.name === "codeBlock" ? "\t" : "\u00a0\u00a0\u00a0\u00a0"));
    return true;
  }
  if (!["paragraph", "heading"].includes($from.parent.type.name)) return false;
  event.preventDefault();
  const node = $from.parent;
  const indent = Math.max(0, Math.min(6, (Number(node.attrs.indent) || 0) + (event.shiftKey ? -1 : 1)));
  view.dispatch(state.tr.setNodeMarkup($from.before(), undefined, { ...node.attrs, indent }));
  return true;
}

export default function RichContentEditor({
  value,
  onChange,
  onImageUpload,
  eyebrow,
  title,
  linkHref,
  linkLabel,
  appearance,
  onAppearanceChange,
  alternate = false,
  disabled = false,
}) {
  const imageInput = useRef(null);
  const imageInputMode = useRef("insert");
  const imageTargetPosition = useRef(null);
  const ribbonId = useId();
  const onChangeRef = useRef(onChange);
  const [sourceMode, setSourceMode] = useState(false);
  const [activeTab, setActiveTab] = useState("home");
  const [uploadingImage, setUploadingImage] = useState(false);
  const [imageError, setImageError] = useState("");
  const [shapeType, setShapeType] = useState("rectangle");

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({ link: false, underline: false }),
      ParagraphFormat,
      PageBreak,
      TextStyle,
      FontSize,
      Color.configure({ types: ["textStyle"] }),
      FontFamily,
      Highlight.configure({ multicolor: true }),
      Underline,
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      Link.configure({ openOnClick: false }),
      Subscript,
      Superscript,
      PageImage.configure({ inline: false, allowBase64: false }),
      PageShape,
      PageTextBox,
      Table.configure({ resizable: false }),
      TableRow,
      TableHeader,
      TableCell,
    ],
    content: preparePageHtml(value || ""),
    editable: !disabled,
    immediatelyRender: false,
    editorProps: {
      attributes: { spellcheck: "true" },
      handleKeyDown: handleCanvasTab,
    },
    onUpdate: ({ editor: currentEditor }) => onChangeRef.current(storePageHtml(currentEditor.getHTML())),
  });

  useEffect(() => {
    if (editor && storePageHtml(editor.getHTML()) !== (value || "")) {
      editor.commands.setContent(preparePageHtml(value || ""), { emitUpdate: false });
    }
  }, [editor, value]);

  useEffect(() => {
    editor?.setEditable(!disabled);
  }, [disabled, editor]);

  async function handleImageUpload(event) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file || !editor || !onImageUpload) return;
    setUploadingImage(true);
    setImageError("");
    try {
      const source = await onImageUpload(file);
      if (source && imageInputMode.current === "shape") {
        const target = imageTargetPosition.current;
        if (typeof target !== "number" || editor.state.doc.nodeAt(target)?.type.name !== "pageShape") {
          throw new Error("The selected shape is no longer available. Select a shape and try again.");
        }
        editor.chain().focus().setNodeSelection(target).updateAttributes("pageShape", { imageSrc: source, imageFit: "contain" }).run();
      } else if (source) {
        editor.chain().focus().setImage({ src: preparePageAssetUrl(source), alt: file.name.replace(/\.[^.]+$/, "") }).run();
      }
    } catch (error) {
      console.error("Could not insert an uploaded image:", error);
      setImageError(error.message || "The image could not be inserted.");
    } finally {
      setUploadingImage(false);
      input.value = "";
    }
  }

  function updateParagraphIndent(direction) {
    const blockType = editor.isActive("heading") ? "heading" : "paragraph";
    const indent = Number(editor.getAttributes(blockType).indent) || 0;
    const nextIndent = Math.max(0, Math.min(6, indent + direction));
    editor.chain().focus().updateAttributes(blockType, { indent: nextIndent }).run();
  }

  function getFixedImageAttributes() {
    const imageNode = editor.view.nodeDOM(editor.state.selection.from);
    const page = imageNode instanceof Element ? imageNode.closest(".rich-editor-page") : null;
    const pageWidth = page?.clientWidth || 0;
    const current = editor.getAttributes("image");
    const fixedAttributes = {
      position: "fixed",
      x: current.position === "fixed" ? current.x : 5,
      y: current.position === "fixed" ? current.y : 15,
    };
    if (!pageWidth || !(imageNode instanceof Element)) return fixedAttributes;
    const width = imageNode.getBoundingClientRect().width;
    return {
      ...fixedAttributes,
      width: Number((Math.max(1, Math.min(100, width / pageWidth * 100))).toFixed(2)),
      widthUnit: "%",
    };
  }

  function changeImageWrap(wrap) {
    const current = editor.getAttributes("image");
    const fixed = wrap === "behind" || wrap === "front" || current.position === "fixed";
    editor.chain().focus().updateAttributes("image", {
      wrap,
      ...(fixed ? getFixedImageAttributes() : { position: "flow" }),
    }).run();
  }

  function changeImagePosition(position) {
    if (position === "fixed") {
      editor.chain().focus().updateAttributes("image", getFixedImageAttributes()).run();
      return;
    }
    const wrap = ["behind", "front"].includes(editor.getAttributes("image").wrap) ? "inline" : editor.getAttributes("image").wrap;
    editor.chain().focus().updateAttributes("image", { position: "flow", wrap }).run();
  }

  if (!editor) return <div className="rich-editor-loading" role="status">Preparing visual editor…</div>;

  const toolsDisabled = disabled || uploadingImage;
  const appearanceStyle = getPageAppearanceStyle(appearance);
  const setAppearance = (field, value) => onAppearanceChange?.(field, value);
  return <div className={disabled ? "rich-editor disabled" : "rich-editor"}>
    <div className="rich-editor-ribbon">
      <div className="rich-editor-tabs" role="tablist" aria-label="Editor menu">
        {["home", "insert", "layout", "design"].map((tab) => <button key={tab} type="button" id={`${ribbonId}-${tab}-tab`} className={activeTab === tab ? "rich-editor-tab active" : "rich-editor-tab"} role="tab" aria-selected={activeTab === tab} aria-controls={`${ribbonId}-panel`} onClick={() => setActiveTab(tab)}>{tab === "layout" ? "Page Layout" : tab[0].toUpperCase() + tab.slice(1)}</button>)}
        <button type="button" className="rich-editor-source-toggle" aria-pressed={sourceMode} disabled={toolsDisabled} onClick={() => setSourceMode((mode) => !mode)}>{sourceMode ? "Visual canvas" : "HTML source"}</button>
      </div>
      <div id={`${ribbonId}-panel`} className="rich-editor-toolbar" role="tabpanel" aria-labelledby={`${ribbonId}-${activeTab}-tab`} aria-label={`${activeTab} commands`}>
        {activeTab === "home" ? <>
          <div className="rich-editor-tool-group" data-label="History">
            <ToolbarButton editor={editor} label="Undo" disabled={toolsDisabled || !editor.can().undo()} onClick={() => editor.chain().focus().undo().run()}>↶</ToolbarButton>
            <ToolbarButton editor={editor} label="Redo" disabled={toolsDisabled || !editor.can().redo()} onClick={() => editor.chain().focus().redo().run()}>↷</ToolbarButton>
          </div>
          <div className="rich-editor-tool-group" data-label="Font">
            <select aria-label="Font family" defaultValue="" disabled={toolsDisabled} onChange={(event) => {
              if (event.target.value) editor.chain().focus().setFontFamily(event.target.value).run();
              event.target.value = "";
            }}>
              <option value="">Font family</option>
              {fontFamilies.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
            <select aria-label="Font size" defaultValue="" disabled={toolsDisabled} onChange={(event) => {
              if (event.target.value) editor.chain().focus().setFontSize(event.target.value).run();
              else editor.chain().focus().unsetFontSize().run();
              event.target.value = "";
            }}>
              <option value="">Font size</option>
              {fontSizes.map((size) => <option key={size} value={size}>{size}</option>)}
            </select>
            <ToolbarButton editor={editor} label="Bold" disabled={toolsDisabled} active={editor.isActive("bold")} onClick={() => editor.chain().focus().toggleBold().run()}><strong>B</strong></ToolbarButton>
            <ToolbarButton editor={editor} label="Italic" disabled={toolsDisabled} active={editor.isActive("italic")} onClick={() => editor.chain().focus().toggleItalic().run()}><em>I</em></ToolbarButton>
            <ToolbarButton editor={editor} label="Underline" disabled={toolsDisabled} active={editor.isActive("underline")} onClick={() => editor.chain().focus().toggleUnderline().run()}><u>U</u></ToolbarButton>
            <ToolbarButton editor={editor} label="Strikethrough" disabled={toolsDisabled} active={editor.isActive("strike")} onClick={() => editor.chain().focus().toggleStrike().run()}><s>S</s></ToolbarButton>
            <ToolbarButton editor={editor} label="Subscript" disabled={toolsDisabled} active={editor.isActive("subscript")} onClick={() => editor.chain().focus().toggleSubscript().run()}>X₂</ToolbarButton>
            <ToolbarButton editor={editor} label="Superscript" disabled={toolsDisabled} active={editor.isActive("superscript")} onClick={() => editor.chain().focus().toggleSuperscript().run()}>X²</ToolbarButton>
            <ToolbarButton editor={editor} label="Inline code" disabled={toolsDisabled} active={editor.isActive("code")} onClick={() => editor.chain().focus().toggleCode().run()}>&lt;/&gt;</ToolbarButton>
            <ToolbarButton editor={editor} label="Clear formatting" disabled={toolsDisabled} onClick={() => editor.chain().focus().unsetAllMarks().clearNodes().run()}>Clear</ToolbarButton>
            <label className="rich-editor-color" title="Text color">A<input type="color" aria-label="Text color" defaultValue="#172033" disabled={toolsDisabled} onChange={(event) => editor.chain().focus().setColor(event.target.value).run()} /></label>
            <label className="rich-editor-color highlight" title="Highlight color">▰<input type="color" aria-label="Highlight color" defaultValue="#fff29a" disabled={toolsDisabled} onChange={(event) => editor.chain().focus().toggleHighlight({ color: event.target.value }).run()} /></label>
          </div>
          <div className="rich-editor-tool-group" data-label="Styles">
            <select aria-label="Paragraph style" defaultValue="" disabled={toolsDisabled} onChange={(event) => {
              const value = event.target.value;
              if (value === "paragraph") editor.chain().focus().setParagraph().run();
              else if (value.startsWith("heading")) editor.chain().focus().toggleHeading({ level: Number(value.slice(-1)) }).run();
              else if (value === "blockquote") editor.chain().focus().toggleBlockquote().run();
              else if (value === "codeBlock") editor.chain().focus().toggleCodeBlock().run();
              event.target.value = "";
            }}>
              <option value="">Paragraph style</option>
              <option value="paragraph">Paragraph</option>
              <option value="heading1">Heading 1</option>
              <option value="heading2">Heading 2</option>
              <option value="heading3">Heading 3</option>
              <option value="blockquote">Block quote</option>
              <option value="codeBlock">Code block</option>
            </select>
          </div>
          <div className="rich-editor-tool-group" data-label="Paragraph">
            <select aria-label="Line spacing" defaultValue="" disabled={toolsDisabled} onChange={(event) => {
              const lineHeight = event.target.value || null;
              const blockType = editor.isActive("heading") ? "heading" : "paragraph";
              editor.chain().focus().updateAttributes(blockType, { lineHeight }).run();
              event.target.value = "";
            }}>
              <option value="">Line spacing</option>
              {allowedLineHeights.map((height) => <option key={height} value={height}>{height}</option>)}
            </select>
            {["left", "center", "right", "justify"].map((alignment) => <ToolbarButton key={alignment} editor={editor} label={`Align ${alignment}`} disabled={toolsDisabled} active={editor.isActive({ textAlign: alignment })} onClick={() => editor.chain().focus().setTextAlign(alignment).run()}><AlignmentIcon alignment={alignment} /></ToolbarButton>)}
            <ToolbarButton editor={editor} label="Bulleted list" disabled={toolsDisabled} active={editor.isActive("bulletList")} onClick={() => editor.chain().focus().toggleBulletList().run()}>• List</ToolbarButton>
            <ToolbarButton editor={editor} label="Numbered list" disabled={toolsDisabled} active={editor.isActive("orderedList")} onClick={() => editor.chain().focus().toggleOrderedList().run()}>1. List</ToolbarButton>
            <ToolbarButton editor={editor} label="Decrease indent" disabled={toolsDisabled} onClick={() => updateParagraphIndent(-1)}>Outdent</ToolbarButton>
            <ToolbarButton editor={editor} label="Increase indent" disabled={toolsDisabled} onClick={() => updateParagraphIndent(1)}>Indent</ToolbarButton>
          </div>
        </> : activeTab === "insert" ? <>
          <div className="rich-editor-tool-group" data-label="Pages">
            <ToolbarButton editor={editor} label="Insert horizontal divider" disabled={toolsDisabled} onClick={() => editor.chain().focus().setHorizontalRule().run()}>Divider</ToolbarButton>
            <ToolbarButton editor={editor} label="Insert page break" disabled={toolsDisabled} onClick={() => editor.chain().focus().insertContent({ type: "pageBreak" }).run()}>Page break</ToolbarButton>
          </div>
          <div className="rich-editor-tool-group" data-label="Images">
            <button type="button" className="rich-editor-tool" aria-label="Upload and insert image" title="Upload and insert image" disabled={toolsDisabled} onClick={() => { imageInputMode.current = "insert"; imageInput.current?.click(); }}>{uploadingImage ? "Uploading…" : "Image"}</button>
            <label className="rich-editor-option">Wrap text
              <select aria-label="Image text wrapping" value={editor.getAttributes("image").wrap || "inline"} disabled={toolsDisabled || !editor.isActive("image")} onChange={(event) => changeImageWrap(event.target.value)}>
                <option value="inline">In line</option>
                <option value="square-left">Square left</option>
                <option value="square-right">Square right</option>
                <option value="behind">Behind text</option>
                <option value="front">In front of text</option>
              </select>
            </label>
            <label className="rich-editor-option">Position
              <select aria-label="Image position" value={editor.getAttributes("image").position || "flow"} disabled={toolsDisabled || !editor.isActive("image")} onChange={(event) => changeImagePosition(event.target.value)}>
                <option value="flow">Move with text</option>
                <option value="fixed">Fix position on page</option>
              </select>
            </label>
          </div>
          <div className="rich-editor-tool-group" data-label="Shapes">
            <select aria-label="Shape type" value={shapeType} disabled={toolsDisabled} onChange={(event) => setShapeType(event.target.value)}>
              <option value="rectangle">Rectangle</option>
              <option value="rounded-rectangle">Rounded rectangle</option>
              <option value="ellipse">Ellipse / circle</option>
              <option value="line">Line</option>
              <option value="arrow">Arrow</option>
              <option value="callout">Callout</option>
            </select>
            <ToolbarButton editor={editor} label={`Insert ${shapeType} shape`} disabled={toolsDisabled} onClick={() => editor.chain().focus().insertContent({ type: "pageShape", attrs: { shape: shapeType } }).run()}>Insert shape</ToolbarButton>
            <label className="rich-editor-option">Shape fill
              <input type="color" aria-label="Shape fill color" value={editor.getAttributes("pageShape").fillColor || "#dcebe6"} disabled={toolsDisabled || !editor.isActive("pageShape")} onChange={(event) => editor.chain().focus().updateAttributes("pageShape", { fillColor: event.target.value }).run()} />
            </label>
            <label className="rich-editor-option">Image fit
              <select aria-label="Shape image fit" value={editor.getAttributes("pageShape").imageFit || "contain"} disabled={toolsDisabled || !editor.isActive("pageShape")} onChange={(event) => editor.chain().focus().updateAttributes("pageShape", { imageFit: event.target.value }).run()}>
                <option value="contain">Fit</option>
                <option value="cover">Crop</option>
              </select>
            </label>
            <button type="button" className="rich-editor-tool" aria-label="Fill selected shape with image" disabled={toolsDisabled || !editor.isActive("pageShape")} onClick={() => {
              imageInputMode.current = "shape";
              imageTargetPosition.current = editor.state.selection.from;
              imageInput.current?.click();
            }}>Picture fill</button>
          </div>
          <div className="rich-editor-tool-group" data-label="Text box">
            <ToolbarButton editor={editor} label="Insert text box" disabled={toolsDisabled} onClick={() => editor.chain().focus().insertContent({ type: "pageTextBox", content: [{ type: "text", text: "Type text here" }] }).run()}>Text box</ToolbarButton>
          </div>
          <input ref={imageInput} className="rich-editor-file-input" type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={handleImageUpload} disabled={toolsDisabled} />
          <div className="rich-editor-tool-group" data-label="Links">
            <ToolbarButton editor={editor} label="Add or edit link" disabled={toolsDisabled} active={editor.isActive("link")} onClick={() => {
              const currentHref = editor.getAttributes("link").href || "https://";
              const href = window.prompt("Enter an HTTPS or page-relative link", currentHref);
              if (href === null) return;
              if (!href.trim()) editor.chain().focus().unsetLink().run();
              else editor.chain().focus().setLink({ href: href.trim() }).run();
            }}>Link</ToolbarButton>
            <ToolbarButton editor={editor} label="Remove link" disabled={toolsDisabled || !editor.isActive("link")} onClick={() => editor.chain().focus().unsetLink().run()}>Unlink</ToolbarButton>
          </div>
          <div className="rich-editor-tool-group" data-label="Media">
            <span>Use Images to insert or fill a selected shape.</span>
          </div>
          <div className="rich-editor-tool-group" data-label="Table">
            <ToolbarButton editor={editor} label="Insert table" disabled={toolsDisabled} onClick={() => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()}>Table</ToolbarButton>
            <ToolbarButton editor={editor} label="Add table row" disabled={toolsDisabled || !editor.isActive("table")} onClick={() => editor.chain().focus().addRowAfter().run()}>+ Row</ToolbarButton>
            <ToolbarButton editor={editor} label="Add table column" disabled={toolsDisabled || !editor.isActive("table")} onClick={() => editor.chain().focus().addColumnAfter().run()}>+ Column</ToolbarButton>
            <ToolbarButton editor={editor} label="Delete table" disabled={toolsDisabled || !editor.isActive("table")} onClick={() => editor.chain().focus().deleteTable().run()}>Delete table</ToolbarButton>
          </div>
        </> : activeTab === "layout" ? <>
          <div className="rich-editor-tool-group" data-label="Page setup">
            <label className="rich-editor-option">Paper size
              <select aria-label="Paper size" value={appearance?.pageSize || ""} disabled={toolsDisabled} onChange={(event) => setAppearance("pageSize", event.target.value)}>
                <option value="">Website width</option>
                <option value="a4">A4</option>
                <option value="letter">Letter</option>
                <option value="legal">Legal</option>
              </select>
            </label>
            <label className="rich-editor-option">Orientation
              <select aria-label="Page orientation" value={appearance?.pageOrientation || "portrait"} disabled={toolsDisabled} onChange={(event) => setAppearance("pageOrientation", event.target.value)}>
                <option value="portrait">Portrait</option>
                <option value="landscape">Landscape</option>
              </select>
            </label>
            <label className="rich-editor-option">Margins
              <select aria-label="Page margins" value={appearance?.pageMargins || ""} disabled={toolsDisabled} onChange={(event) => setAppearance("pageMargins", event.target.value)}>
                <option value="">Theme margins</option>
                <option value="normal">Normal</option>
                <option value="narrow">Narrow</option>
                <option value="moderate">Moderate</option>
                <option value="wide">Wide</option>
              </select>
            </label>
          </div>
        </> : <>
          <div className="rich-editor-tool-group" data-label="Page color">
            <label className="rich-editor-option">Background<input type="color" aria-label="Page background color" value={appearance?.backgroundColor || "#ffffff"} disabled={toolsDisabled} onChange={(event) => setAppearance("backgroundColor", event.target.value)} /></label>
            <label className="rich-editor-option">Text color<input type="color" aria-label="Default text color" value={appearance?.textColor || "#172033"} disabled={toolsDisabled} onChange={(event) => setAppearance("textColor", event.target.value)} /></label>
            <label className="rich-editor-option">Border<input type="color" aria-label="Page border color" value={appearance?.pageBorderColor || "#d6dee8"} disabled={toolsDisabled} onChange={(event) => setAppearance("pageBorderColor", event.target.value)} /></label>
            <button type="button" className="rich-editor-tool" disabled={toolsDisabled || !appearance?.pageBorderColor} onClick={() => setAppearance("pageBorderColor", "")}>No border</button>
          </div>
          <div className="rich-editor-tool-group" data-label="Typography">
            <label className="rich-editor-option">Default font
              <select aria-label="Default font" value={appearance?.fontFamily || ""} disabled={toolsDisabled} onChange={(event) => setAppearance("fontFamily", event.target.value)}>
                <option value="">Theme default</option>
                <option value="system">System sans-serif</option>
                <option value="serif">Serif</option>
                <option value="mono">Monospace</option>
              </select>
            </label>
            <label className="rich-editor-option">Default size
              <select aria-label="Default font size" value={appearance?.fontSize || ""} disabled={toolsDisabled} onChange={(event) => setAppearance("fontSize", event.target.value)}>
                <option value="">Theme default</option>
                <option value="14px">14 px</option>
                <option value="16px">16 px</option>
                <option value="18px">18 px</option>
                <option value="20px">20 px</option>
              </select>
            </label>
          </div>
        </>}
      </div>
    </div>
    <div className="rich-editor-canvas-stage">
      <div className="rich-editor-page" style={appearanceStyle}>
        <section className={`editable-content-section${alternate ? " rich-editor-alternate-section" : ""}`} style={appearanceStyle}>
          <div className="editable-content-section-inner" style={appearanceStyle}>
            {eyebrow ? <span>{eyebrow}</span> : null}
            {title ? <h2>{title}</h2> : null}
            {sourceMode
              ? <textarea className="rich-editor-source editable-content-body" rows="12" value={value || ""} onChange={(event) => onChangeRef.current(event.target.value)} disabled={disabled} aria-label="HTML source" />
              : <EditorContent editor={editor} className="editable-content-body rich-editor-canvas" aria-label="Formatted page content" />}
            {linkHref && linkLabel ? <span className="editable-content-link-preview">{linkLabel}<span aria-hidden="true"> ↗</span></span> : null}
          </div>
        </section>
      </div>
    </div>
    {imageError ? <p className="rich-editor-error" role="alert">{imageError}</p> : null}
  </div>;
}
