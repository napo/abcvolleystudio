import {
  BookOpen,
  CalendarRange,
  ClipboardCheck,
  Library,
  Settings,
  PenTool,
  Archive,
  BarChart3,
  Network,
  Volleyball,
  WifiOff,
} from "lucide-react";
import { useEffect, useState } from "react";
import { NavLink, Outlet } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { resolveLanguage, setLanguage, type SupportedLanguage } from "../i18n";

const navigation = [
  { to: "/", labelKey: "nav.catalog", icon: Library },
  { to: "/sessions", labelKey: "nav.sessions", icon: CalendarRange },
  { to: "/authoring", labelKey: "nav.authoring", icon: PenTool },
  { to: "/archive", labelKey: "nav.archive", icon: Archive },
  { to: "/statistics", labelKey: "nav.statistics", icon: BarChart3 },
  { to: "/methodology", labelKey: "nav.methodology", icon: BookOpen },
  { to: "/theory-exercises", labelKey: "nav.theoryExercises", icon: Network },
  { to: "/review", labelKey: "nav.review", icon: ClipboardCheck },
  { to: "/settings", labelKey: "nav.settings", icon: Settings },
];

export function AppShell() {
  const { t, i18n } = useTranslation();
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <NavLink to="/" className="brand" aria-label="ABC Volley Studio">
          <span className="brand__mark">
            <Volleyball size={25} />
          </span>
          <span>
            <strong>ABC</strong>
            <small>Volley Studio</small>
          </span>
        </NavLink>
        <nav className="primary-nav" aria-label={t("nav.primary")}>
          {navigation.map(({ to, labelKey, icon: Icon }) => (
            <NavLink key={to} to={to} end={to === "/"}>
              <Icon size={19} />
              <span>{t(labelKey)}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar__footer">
          <label className="language-select">
            <span>{t("language.label")}</span>
            <select
              value={resolveLanguage(i18n.resolvedLanguage)}
              onChange={(event) => void setLanguage(event.target.value as SupportedLanguage)}
            >
              <option value="it">IT · {t("language.it")}</option>
              <option value="en">EN · {t("language.en")}</option>
              <option value="zh">ZH · {t("language.zh")}</option>
            </select>
          </label>
          <span className={`status-dot ${online ? "" : "status-dot--offline"}`} />
          {online ? t("status.online") : <><WifiOff size={14} /> {t("status.offline")}</>}
          <small>{t("status.catalog", { version: __ABC_CONTENT_VERSION__ })}</small>
        </div>
      </aside>
      <label className="mobile-language-select">
        <span className="sr-only">{t("language.label")}</span>
        <select
          aria-label={t("language.label")}
          value={resolveLanguage(i18n.resolvedLanguage)}
          onChange={(event) => void setLanguage(event.target.value as SupportedLanguage)}
        >
          <option value="it">IT</option>
          <option value="en">EN</option>
          <option value="zh">ZH</option>
        </select>
      </label>
      <div className="workspace">
        <Outlet />
      </div>
      <nav className="bottom-nav" aria-label={t("nav.mobile")}>
        {navigation.map(({ to, labelKey, icon: Icon }) => (
          <NavLink key={to} to={to} end={to === "/"}>
            <Icon size={20} />
            <span>{t(labelKey)}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
