import { useState } from "react";
import { t, setLanguage } from "../i18n";

const automations = ["new_message", "out_of_hours", "appointment_reminder", "follow_up"];
const days = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];

export default function Settings() {
  const [enabled, setEnabled] = useState(["out_of_hours", "appointment_reminder", "follow_up"]);
  const [workingDays, setWorkingDays] = useState(["mon", "tue", "wed", "thu", "fri"]);

  const toggle = (value, setter) => setter((current) => (current.includes(value) ? current.filter((item) => item !== value) : [...current, value]));

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">{t("settings.title")}</h1>
      <section className="card">
        <h2 className="font-semibold">{t("settings.automations")}</h2>
        <div className="mt-4 grid gap-3">
          {automations.map((item) => (
            <label key={item} className="flex items-center justify-between rounded-lg bg-soft p-3">
              <span>{t(`automation.${item}`)}</span>
              <input type="checkbox" checked={enabled.includes(item)} onChange={() => toggle(item, setEnabled)} />
            </label>
          ))}
        </div>
      </section>
      <section className="card">
        <h2 className="font-semibold">{t("settings.workingHours")}</h2>
        <div className="mt-4 flex flex-wrap gap-2">
          <input className="field w-36" type="time" defaultValue="09:00" />
          <input className="field w-36" type="time" defaultValue="18:00" />
        </div>
      </section>
      <section className="card">
        <h2 className="font-semibold">{t("settings.workingDays")}</h2>
        <div className="mt-4 flex flex-wrap gap-2">
          {days.map((day) => (
            <button key={day} className={workingDays.includes(day) ? "button-primary" : "button-secondary"} onClick={() => toggle(day, setWorkingDays)}>{t(`onboarding.day.${day}`)}</button>
          ))}
        </div>
      </section>
      <section className="card">
        <h2 className="font-semibold">{t("settings.questions")}</h2>
        <textarea className="field mt-4 min-h-28" defaultValue={t("settings.defaultQuestions")} />
      </section>
      <section className="card">
        <h2 className="font-semibold">{t("settings.whatsapp")}</h2>
        <p className="mt-2 text-sm text-muted">{t("settings.whatsappPlaceholder")}</p>
      </section>
      <section className="card">
        <h2 className="font-semibold">{t("settings.language")}</h2>
        <select className="field mt-4 max-w-xs" defaultValue={localStorage.getItem("useassistia:language") || "pt-BR"} onChange={(event) => setLanguage(event.target.value)}>
          <option value="pt-BR">{t("onboarding.option.ptbr")}</option>
          <option value="en">{t("onboarding.option.en")}</option>
        </select>
      </section>
      <section className="card">
        <h2 className="font-semibold">{t("settings.subscription")}</h2>
        <button className="button-secondary mt-4">{t("settings.subscription")}</button>
      </section>
    </div>
  );
}
