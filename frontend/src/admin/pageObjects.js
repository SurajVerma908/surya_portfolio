import { mergeAttributes, Node as TiptapNode } from "@tiptap/core";
import { NodeSelection } from "@tiptap/pm/state";
import Image from "@tiptap/extension-image";
import { preparePageAssetUrl } from "../pageContent";

const wrapModes = ["inline", "square-left", "square-right", "behind", "front"];
const shapeTypes = ["rectangle", "rounded-rectangle", "ellipse", "line", "arrow", "callout"];

function boundedNumber(value, min, max) {
  const number = Number.parseFloat(value);
  return Number.isFinite(number) && number >= min && number <= max ? number : null;
}

function parsePercent(value, fallback) {
  const match = String(value || "").match(/^(\d+(?:\.\d+)?)%$/);
  return match ? boundedNumber(match[1], 0, 100) ?? fallback : fallback;
}

function parseDimension(element, property, attribute) {
  const styleValue = element.style[property];
  if (styleValue) {
    const percent = styleValue.match(/^(\d+(?:\.\d+)?)%$/);
    if (percent) return { value: boundedNumber(percent[1], 1, 2000), unit: "%" };
    const pixels = styleValue.match(/^(\d+(?:\.\d+)?)px$/);
    if (pixels) return { value: boundedNumber(pixels[1], 1, 4000), unit: "px" };
  }
  const attrValue = boundedNumber(element.getAttribute(attribute), 1, 4000);
  return { value: attrValue, unit: "px" };
}

function pageElement(dom) {
  return dom.closest(".rich-editor-page") || dom.closest(".editable-content-sections");
}

function createObjectView({ node: initialNode, view, getPos }, kind) {
  let node = initialNode;
  let pointerAction = null;
  const dom = document.createElement("div");
  const media = kind === "textBox" ? null : document.createElement("img");
  const contentDOM = kind === "textBox" ? document.createElement("div") : null;
  const resizeHandle = document.createElement("button");
  const moveHandle = kind === "textBox" ? document.createElement("button") : null;
  if (kind !== "textBox") dom.contentEditable = "false";
  if (media) media.draggable = false;
  resizeHandle.type = "button";
  resizeHandle.className = "page-object-resize-handle";
  resizeHandle.setAttribute("aria-label", `Resize ${kind === "image" ? "image" : kind === "shape" ? "shape" : "text box"}`);
  resizeHandle.title = "Drag to resize";
  if (contentDOM) {
    contentDOM.className = "page-text-box-content";
    moveHandle.type = "button";
    moveHandle.className = "page-object-move-handle";
    moveHandle.setAttribute("aria-label", "Move text box");
    moveHandle.title = "Drag to move";
    moveHandle.textContent = "↕";
    dom.append(contentDOM, moveHandle, resizeHandle);
  } else {
    dom.append(media, resizeHandle);
  }

  function attributes() {
    return node.attrs;
  }

  function isFixed() {
    return kind === "shape" || kind === "textBox" || attributes().position === "fixed" ||
      attributes().wrap === "behind" || attributes().wrap === "front";
  }

  function updateDOM() {
    const attrs = attributes();
    dom.className = `page-object-node ${kind === "image" ? "page-image-node" : kind === "shape" ? `page-shape page-shape-${attrs.shape}` : "page-text-box"}`;
    dom.dataset.position = isFixed() ? "fixed" : "flow";
    dom.dataset.wrap = attrs.wrap || "inline";
    dom.dataset.pageShape = attrs.shape || "";
    dom.dataset.pageTextBox = kind === "textBox" ? "true" : "";
    dom.dataset.selected = view.state.selection instanceof NodeSelection &&
      view.state.selection.from === getPos() ? "true" : "false";
    dom.style.position = isFixed() ? "absolute" : "relative";
    dom.style.left = isFixed() ? `${attrs.x ?? 5}%` : "";
    dom.style.top = isFixed() ? `${attrs.y ?? 15}%` : "";
    dom.style.zIndex = attrs.wrap === "behind" ? "0" : attrs.wrap === "front" ? "2" : "1";
    dom.style.float = attrs.wrap === "square-left" ? "left" : attrs.wrap === "square-right" ? "right" : "none";
    dom.style.width = attrs.width ? `${attrs.width}${kind === "image" ? (attrs.widthUnit || "px") : "%"}` : "";
    dom.style.height = kind === "image" ? (attrs.height ? `${attrs.height}px` : "") : `${attrs.height || (kind === "shape" ? 20 : 24)}%`;
    dom.style.backgroundColor = kind === "shape" || kind === "textBox" ? attrs.fillColor || "transparent" : "";
    if (kind === "textBox") return;
    media.hidden = kind === "shape" && !attrs.imageSrc;
    if (kind === "image") {
      if (attrs.src) media.src = preparePageAssetUrl(attrs.src);
      else media.removeAttribute("src");
      media.alt = attrs.alt || "";
      media.className = "page-object-media";
      media.style.objectFit = "contain";
    } else {
      if (attrs.imageSrc) media.src = preparePageAssetUrl(attrs.imageSrc);
      else media.removeAttribute("src");
      media.alt = "";
      media.className = "page-shape-fill";
      media.style.objectFit = attrs.imageFit || "contain";
    }
  }

  function selectNode() {
    const pos = getPos();
    if (typeof pos !== "number") return;
    view.dispatch(view.state.tr.setSelection(NodeSelection.create(view.state.doc, pos)));
  }

  function updateAttributes(nextAttributes) {
    const pos = getPos();
    if (typeof pos !== "number") return;
    const currentNode = view.state.doc.nodeAt(pos);
    if (!currentNode) return;
    view.dispatch(view.state.tr.setNodeMarkup(pos, undefined, { ...currentNode.attrs, ...nextAttributes }));
  }

  function startPointerAction(event, action) {
    if (event.button !== 0) return;
    const page = pageElement(dom);
    if (!page) return;
    event.preventDefault();
    event.stopPropagation();
    selectNode();
    const pageRect = page.getBoundingClientRect();
    const pageWidth = page.clientWidth || pageRect.width;
    const pageHeight = page.clientHeight || pageRect.height;
    const objectRect = dom.getBoundingClientRect();
    pointerAction = {
      action,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      x: attributes().x ?? 5,
      y: attributes().y ?? 15,
      width: objectRect.width / (pageRect.width / pageWidth),
      height: objectRect.height / (pageRect.height / pageHeight),
      pageWidth,
      pageHeight,
      pageRect,
      ratio: objectRect.height ? objectRect.width / objectRect.height : 1,
    };
    dom.setPointerCapture(event.pointerId);
  }

  function onPointerDown(event) {
    if (event.target === resizeHandle) {
      startPointerAction(event, "resize");
      return;
    }
    if (moveHandle && event.target === moveHandle) {
      startPointerAction(event, "move");
      return;
    }
    if (kind !== "textBox" && isFixed()) startPointerAction(event, "move");
  }

  function onPointerMove(event) {
    if (!pointerAction || pointerAction.pointerId !== event.pointerId) return;
    const scaleX = pointerAction.pageRect.width / pointerAction.pageWidth || 1;
    const scaleY = pointerAction.pageRect.height / pointerAction.pageHeight || 1;
    const deltaX = (event.clientX - pointerAction.startX) / scaleX;
    const deltaY = (event.clientY - pointerAction.startY) / scaleY;
    if (pointerAction.action === "move") {
      dom.style.left = `${Math.max(0, Math.min(100, pointerAction.x + deltaX / pointerAction.pageWidth * 100))}%`;
      dom.style.top = `${Math.max(0, Math.min(100, pointerAction.y + deltaY / pointerAction.pageHeight * 100))}%`;
      return;
    }
    const width = Math.max(2, pointerAction.width + deltaX);
    if (kind === "image") {
      dom.style.width = isFixed() ? `${Math.min(100, width / pointerAction.pageWidth * 100)}%` : `${width}px`;
      dom.style.height = "";
      return;
    }
    const height = Math.max(2, pointerAction.height + deltaY);
    dom.style.width = `${Math.min(100, width / pointerAction.pageWidth * 100)}%`;
    dom.style.height = `${Math.min(100, height / pointerAction.pageHeight * 100)}%`;
  }

  function onPointerUp(event) {
    if (!pointerAction || pointerAction.pointerId !== event.pointerId) return;
    const action = pointerAction;
    const scaleX = action.pageRect.width / action.pageWidth || 1;
    const scaleY = action.pageRect.height / action.pageHeight || 1;
    const deltaX = (event.clientX - action.startX) / scaleX;
    const deltaY = (event.clientY - action.startY) / scaleY;
    pointerAction = null;
    if (action.action === "move") {
      updateAttributes({
        x: Math.max(0, Math.min(100, Number((action.x + deltaX / action.pageWidth * 100).toFixed(2)))),
        y: Math.max(0, Math.min(100, Number((action.y + deltaY / action.pageHeight * 100).toFixed(2)))),
      });
      return;
    }
    const width = Math.max(2, action.width + deltaX);
    if (kind === "image") {
      const fixed = isFixed();
      updateAttributes({
        width: Number((fixed ? Math.min(100, width / action.pageWidth * 100) : width).toFixed(2)),
        widthUnit: fixed ? "%" : "px",
        height: null,
      });
      return;
    }
    updateAttributes({
      width: Number(Math.min(100, width / action.pageWidth * 100).toFixed(2)),
      height: Number(Math.min(100, Math.max(2, action.height + deltaY) / action.pageHeight * 100).toFixed(2)),
    });
  }

  dom.addEventListener("pointerdown", onPointerDown);
  dom.addEventListener("pointermove", onPointerMove);
  dom.addEventListener("pointerup", onPointerUp);
  dom.addEventListener("pointercancel", onPointerUp);
  updateDOM();

  return {
    dom,
    update(updatedNode) {
      if (updatedNode.type !== node.type) return false;
      node = updatedNode;
      updateDOM();
      return true;
    },
    selectNode() {
      dom.classList.add("ProseMirror-selectednode");
    },
    deselectNode() {
      dom.classList.remove("ProseMirror-selectednode");
    },
    stopEvent(event) {
      return event.target === resizeHandle || event.target === moveHandle || Boolean(pointerAction);
    },
    ignoreMutation(mutation) {
      return !contentDOM || !contentDOM.contains(mutation.target);
    },
    ...(contentDOM ? { contentDOM } : {}),
    destroy() {
      dom.removeEventListener("pointerdown", onPointerDown);
      dom.removeEventListener("pointermove", onPointerMove);
      dom.removeEventListener("pointerup", onPointerUp);
      dom.removeEventListener("pointercancel", onPointerUp);
    },
  };
}

export const PageImage = Image.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      width: {
        default: null,
        rendered: false,
        parseHTML: (element) => parseDimension(element, "width", "width").value,
      },
      widthUnit: {
        default: "px",
        rendered: false,
        parseHTML: (element) => parseDimension(element, "width", "width").unit,
      },
      height: {
        default: null,
        rendered: false,
        parseHTML: (element) => parseDimension(element, "height", "height").value,
      },
      wrap: {
        default: "inline",
        rendered: false,
        parseHTML: (element) => wrapModes.includes(element.dataset.wrap) ? element.dataset.wrap : "inline",
      },
      position: {
        default: "flow",
        rendered: false,
        parseHTML: (element) => element.dataset.position === "fixed" ? "fixed" : "flow",
      },
      x: { default: 5, rendered: false, parseHTML: (element) => parsePercent(element.style.left, 5) },
      y: { default: 15, rendered: false, parseHTML: (element) => parsePercent(element.style.top, 15) },
    };
  },
  renderHTML({ HTMLAttributes, node }) {
    const attrs = node.attrs;
    const fixed = attrs.position === "fixed" || attrs.wrap === "behind" || attrs.wrap === "front";
    const style = [];
    if (attrs.width) style.push(`width:${attrs.width}${attrs.widthUnit || "px"}`);
    if (attrs.height) style.push(`height:${attrs.height}px`);
    if (attrs.wrap === "square-left") style.push("float:left");
    if (attrs.wrap === "square-right") style.push("float:right");
    if (fixed) {
      style.push(`position:absolute`, `left:${attrs.x ?? 5}%`, `top:${attrs.y ?? 15}%`);
      style.push(`z-index:${attrs.wrap === "behind" ? 0 : attrs.wrap === "front" ? 2 : 1}`);
    }
    return ["img", mergeAttributes(HTMLAttributes, {
      "data-wrap": attrs.wrap || "inline",
      "data-position": fixed ? "fixed" : "flow",
      style: style.join(";"),
    })];
  },
  addNodeView() {
    return (props) => createObjectView(props, "image");
  },
});

export const PageShape = TiptapNode.create({
  name: "pageShape",
  group: "block",
  atom: true,
  selectable: true,
  addAttributes() {
    return {
      shape: {
        default: "rectangle",
        rendered: false,
        parseHTML: (element) => shapeTypes.includes(element.dataset.pageShape) ? element.dataset.pageShape : "rectangle",
      },
      width: { default: 30, rendered: false, parseHTML: (element) => parsePercent(element.style.width, 30) },
      height: { default: 20, rendered: false, parseHTML: (element) => parsePercent(element.style.height, 20) },
      fillColor: {
        default: "#dcebe6",
        rendered: false,
        parseHTML: (element) => /^#[0-9a-f]{6}$/i.test(element.style.backgroundColor) ? element.style.backgroundColor : "#dcebe6",
      },
      imageSrc: {
        default: "",
        rendered: false,
        parseHTML: (element) => element.querySelector("img.page-shape-fill")?.getAttribute("src") || "",
      },
      imageFit: {
        default: "contain",
        rendered: false,
        parseHTML: (element) => element.dataset.fit === "cover" ? "cover" : "contain",
      },
      x: { default: 8, rendered: false, parseHTML: (element) => parsePercent(element.style.left, 8) },
      y: { default: 15, rendered: false, parseHTML: (element) => parsePercent(element.style.top, 15) },
    };
  },
  parseHTML() {
    return [{ tag: "div.page-shape" }];
  },
  renderHTML({ node }) {
    const attrs = node.attrs;
    const style = `position:absolute;left:${attrs.x}%;top:${attrs.y}%;z-index:1;width:${attrs.width}%;height:${attrs.height}%;background-color:${attrs.fillColor || "transparent"}`;
    const children = attrs.imageSrc
      ? [["img", { class: "page-shape-fill", src: attrs.imageSrc, alt: "", style: `object-fit:${attrs.imageFit}` }]]
      : [];
    return ["div", mergeAttributes({
      class: `page-shape page-shape-${attrs.shape}`,
      "data-page-shape": attrs.shape,
      "data-fit": attrs.imageFit,
      style,
    }), ...children];
  },
  addNodeView() {
    return (props) => createObjectView(props, "shape");
  },
});

export const PageTextBox = TiptapNode.create({
  name: "pageTextBox",
  group: "block",
  content: "inline*",
  defining: true,
  isolating: true,
  selectable: true,
  addAttributes() {
    return {
      width: { default: 40, rendered: false, parseHTML: (element) => parsePercent(element.style.width, 40) },
      height: { default: 24, rendered: false, parseHTML: (element) => parsePercent(element.style.height, 24) },
      fillColor: {
        default: "#ffffff",
        rendered: false,
        parseHTML: (element) => /^#[0-9a-f]{6}$/i.test(element.style.backgroundColor) ? element.style.backgroundColor : "#ffffff",
      },
      x: { default: 8, rendered: false, parseHTML: (element) => parsePercent(element.style.left, 8) },
      y: { default: 15, rendered: false, parseHTML: (element) => parsePercent(element.style.top, 15) },
    };
  },
  parseHTML() {
    return [{ tag: "div[data-page-text-box='true']" }];
  },
  renderHTML({ node }) {
    const attrs = node.attrs;
    const style = `position:absolute;left:${attrs.x}%;top:${attrs.y}%;z-index:2;width:${attrs.width}%;height:${attrs.height}%;background-color:${attrs.fillColor || "#ffffff"}`;
    return ["div", mergeAttributes({ class: "page-text-box", "data-page-text-box": "true", style }), 0];
  },
  addNodeView() {
    return (props) => createObjectView(props, "textBox");
  },
});
