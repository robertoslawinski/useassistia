import { Link } from "react-router-dom";
import { t } from "../i18n";

export default function Landing() {
  return (
    <main className="min-h-screen bg-app px-5 py-8 text-ink">
      <nav className="mx-auto flex max-w-6xl items-center justify-between">
        <div className="text-xl font-bold">UseAssist<span className="text-primary">IA</span></div>
        <Link className="button-secondary" to="/login">{t("landing.cta")}</Link>
      </nav>
      <section className="mx-auto grid max-w-6xl gap-8 py-16 md:grid-cols-[1.05fr_0.95fr] md:items-center">
        <div>
          <p className="text-sm font-semibold text-primary">{t("brand.domain")}</p>
          <h1 className="mt-4 max-w-2xl text-4xl font-bold tracking-normal md:text-6xl">{t("landing.title")}</h1>
          <p className="mt-5 max-w-xl text-lg text-muted">{t("brand.promise")}</p>
          <p className="mt-3 max-w-xl text-base text-muted">{t("landing.copy")}</p>
          <Link className="button-primary mt-7 inline-flex" to="/login">{t("landing.cta")}</Link>
        </div>
        <div className="rounded-2xl border border-line bg-white p-4">
          <div className="space-y-3">
            <div className="max-w-[80%] rounded-xl bg-soft p-3 text-sm">{t("landing.demoLead")}</div>
            <div className="ml-auto max-w-[86%] rounded-xl bg-primary p-3 text-sm text-white">{t("landing.demoReply")}</div>
            <div className="rounded-xl border border-line p-3 text-sm text-muted">{t("dashboard.assistantActive")}</div>
          </div>
        </div>
      </section>
    </main>
  );
}
