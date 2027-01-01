const sanitizeHtml = require("sanitize-html");

const validWrapModes = new Set(["inline", "square-left", "square-right", "behind", "front"]);
const validShapeTypes = new Set(["rectangle", "rounded-rectangle", "ellipse", "line", "arrow", "callout"]);

function removeStyleProperties(attributes, properties) {
  if (!attributes.style) return;
  attributes.style = attributes.style.split(";")
    .filter((declaration) => !properties.has(declaration.split(":")[0].trim().toLowerCase()))
    .join(";");
}

const pageHtmlOptions = {
  allowedTags: [
    "address", "article", "aside", "blockquote", "br", "caption", "code", "dd", "del", "details",
    "a", "div", "dl", "dt", "em", "figcaption", "figure", "h2", "h3", "h4", "hr", "i", "img",
    "li", "mark", "ol", "p", "picture", "pre", "s", "small", "source", "span", "strong", "sub",
    "summary", "sup", "table", "tbody", "td", "th", "thead", "tr", "u", "ul",
  ],
  allowedAttributes: {
    "*": ["class", "style"],
    a: ["href", "target", "rel"],
    img: ["src", "alt", "width", "height", "loading", "data-wrap", "data-position"],
    div: ["data-page-shape", "data-fit", "data-page-text-box"],
    source: ["src", "type", "media"],
    td: ["colspan", "rowspan"],
    th: ["colspan", "rowspan", "scope"],
  },
  transformTags: {
    img: (tagName, attributes) => {
      if (!validWrapModes.has(attributes["data-wrap"])) delete attributes["data-wrap"];
      if (!["flow", "fixed"].includes(attributes["data-position"])) delete attributes["data-position"];
      if (attributes["data-position"] !== "fixed") {
        removeStyleProperties(attributes, new Set(["position", "left", "top", "z-index"]));
      }
      if (!["square-left", "square-right"].includes(attributes["data-wrap"])) {
        removeStyleProperties(attributes, new Set(["float"]));
      }
      return { tagName, attribs: attributes };
    },
    div: (tagName, attributes) => {
      const isShape = validShapeTypes.has(attributes["data-page-shape"]);
      const isTextBox = attributes["data-page-text-box"] === "true";
      if (!isShape && !isTextBox) {
        delete attributes["data-page-shape"];
        removeStyleProperties(attributes, new Set(["position", "left", "top", "z-index", "width", "height"]));
      }
      if (!isShape) delete attributes["data-page-shape"];
      if (!isTextBox) delete attributes["data-page-text-box"];
      if (!["contain", "cover"].includes(attributes["data-fit"])) delete attributes["data-fit"];
      return { tagName, attribs: attributes };
    },
  },
  allowedSchemes: ["http", "https"],
  allowedSchemesAppliedToAttributes: ["href", "src"],
  allowProtocolRelative: false,
  allowedStyles: {
    "*": {
      color: [/^#[0-9a-f]{3,8}$/i, /^rgba?\([\d.,%\s]+\)$/i, /^hsla?\([\d.,%\s]+\)$/i, /^(?:inherit|transparent)$/i],
      "background-color": [/^#[0-9a-f]{3,8}$/i, /^rgba?\([\d.,%\s]+\)$/i, /^hsla?\([\d.,%\s]+\)$/i, /^(?:inherit|transparent)$/i],
      "font-family": [/^[a-z0-9 _'-]+(?:\s*,\s*[a-z0-9 _'-]+)*$/i],
      "font-size": [/^\d+(?:\.\d+)?(?:px|em|rem|%)$/i],
      "line-height": [/^(?:1|1\.15|1\.5|2|2\.5|3)$/],
      "margin-left": [/^(?:0|(?:24|48|72|96|120|144)px)$/],
      "text-align": [/^(?:left|right|center|justify)$/i],
    },
    img: {
      width: [/^(?:[1-9]\d{0,3}(?:\.\d{1,2})?px|(?:100(?:\.0{1,2})?|(?:[1-9]?\d)(?:\.\d{1,2})?)%)$/i],
      height: [/^(?:[1-9]\d{0,3}(?:\.\d{1,2})?px|(?:100(?:\.0{1,2})?|(?:[1-9]?\d)(?:\.\d{1,2})?)%)$/i],
      position: [/^absolute$/i],
      left: [/^(?:100(?:\.0{1,2})?|(?:[1-9]?\d)(?:\.\d{1,2})?)%$/i],
      top: [/^(?:100(?:\.0{1,2})?|(?:[1-9]?\d)(?:\.\d{1,2})?)%$/i],
      "z-index": [/^(?:0|1|2)$/],
      float: [/^(?:left|right)$/i],
      "object-fit": [/^(?:contain|cover)$/i],
    },
    div: {
      width: [/^(?:[1-9]\d{0,3}(?:\.\d{1,2})?px|(?:100(?:\.0{1,2})?|(?:[1-9]?\d)(?:\.\d{1,2})?)%)$/i],
      height: [/^(?:[1-9]\d{0,3}(?:\.\d{1,2})?px|(?:100(?:\.0{1,2})?|(?:[1-9]?\d)(?:\.\d{1,2})?)%)$/i],
      position: [/^absolute$/i],
      left: [/^(?:100(?:\.0{1,2})?|(?:[1-9]?\d)(?:\.\d{1,2})?)%$/i],
      top: [/^(?:100(?:\.0{1,2})?|(?:[1-9]?\d)(?:\.\d{1,2})?)%$/i],
      "z-index": [/^(?:0|1|2)$/],
    },
  },
};

module.exports = (html) => sanitizeHtml(html, pageHtmlOptions);
