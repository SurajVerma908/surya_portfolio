import { Link } from "react-router-dom";
import { getPageAppearanceStyle, isExternalPageLink, preparePageHtml } from "../pageContent";
import "./EditableContentSections.css";

function SectionLink({ href, children, previewOnly }) {
  if (previewOnly) {
    return <span className="editable-content-link-preview">{children}</span>;
  }
  if (isExternalPageLink(href)) {
    return <a href={href} target="_blank" rel="noreferrer">{children}</a>;
  }
  return <Link to={href}>{children}</Link>;
}

export default function EditableContentSections({ sections = [], previewOnly = false, appearance }) {
  const visibleSections = sections.filter((section) => section.visible);
  if (!visibleSections.length) return null;
  const appearanceStyle = getPageAppearanceStyle(appearance);

  return <div className="editable-content-sections" style={appearanceStyle}>
    {visibleSections.map((section) => <section className="editable-content-section" key={section.id} style={appearanceStyle}>
      <div className="editable-content-section-inner" style={appearanceStyle}>
        {section.eyebrow ? <span>{section.eyebrow}</span> : null}
        {section.title ? <h2>{section.title}</h2> : null}
        {section.body ? <div className="editable-content-body" dangerouslySetInnerHTML={{ __html: preparePageHtml(section.body) }} /> : null}
        {section.href && section.linkLabel ? <SectionLink href={section.href} previewOnly={previewOnly}>{section.linkLabel}<span aria-hidden="true"> ↗</span></SectionLink> : null}
      </div>
    </section>)}
  </div>;
}
