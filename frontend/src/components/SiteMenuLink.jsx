import { Link, NavLink } from "react-router-dom";
import { isExternalSiteLink } from "../siteContent";

export default function SiteMenuLink({ item, className, onClick, activeClassName }) {
  const children = item.children || [];
  const menuClass = `site-menu-item${children.length ? " has-children" : ""}`;
  let link;

  if (isExternalSiteLink(item.href)) {
    link = <a className={className} href={item.href} target="_blank" rel="noreferrer" onClick={onClick}>{item.label}</a>;
  } else if (activeClassName) {
    link = <NavLink className={({ isActive }) => `${className || ""} ${isActive ? activeClassName : ""}`.trim()} to={item.href} onClick={onClick}>{item.label}</NavLink>;
  } else {
    link = <Link className={className} to={item.href} onClick={onClick}>{item.label}</Link>;
  }

  return <div className={menuClass}>
    <div className="site-menu-row">
      {link}
    </div>
    {children.length ? <div className="site-submenu">
      {children.map((child) => <SiteMenuLink key={child.id} item={child} className={className} activeClassName={activeClassName} onClick={onClick} />)}
    </div> : null}
  </div>;
}
