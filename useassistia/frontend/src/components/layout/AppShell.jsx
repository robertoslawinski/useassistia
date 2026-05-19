import { NavLink, Outlet } from "react-router-dom";
import { t } from "../../i18n";

const nav = [
  ["/dashboard", "nav.dashboard"],
  ["/clients", "nav.clients"],
  ["/settings", "nav.settings"],
  ["/billing", "nav.billing"]
];

export const AppShell = () => (
  <div className="min-h-screen bg-app text-ink">
    <aside className="fixed bottom-0 left-0 right-0 z-20 border-t border-line bg-white px-3 py-2 md:bottom-auto md:right-auto md:top-0 md:h-screen md:w-64 md:border-r md:border-t-0 md:p-6">
      <div className="hidden text-2xl font-bold md:block">
        UseAssist<span className="text-primary">IA</span>
      </div>
      <nav className="flex justify-around gap-2 md:mt-10 md:flex-col">
        {nav.map(([to, label]) => (
          <NavLink key={to} to={to} className={({ isActive }) => `rounded-lg px-3 py-2 text-sm font-medium ${isActive ? "bg-primary text-white" : "text-muted hover:bg-soft"}`}>
            {t(label)}
          </NavLink>
        ))}
      </nav>
    </aside>
    <main className="mx-auto min-h-screen max-w-6xl px-4 pb-24 pt-5 md:ml-64 md:px-8 md:pb-10">
      <Outlet />
    </main>
  </div>
);
