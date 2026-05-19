import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { t, setLanguage } from "../i18n";
import { api } from "../services/api";

const days = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
const automationKeys = ["out_of_hours", "appointment_reminder", "follow_up"];

const initialProfile = {
  name: "",
  company_name: "",
  profession: "",
  country: "BR",
  language: "pt-BR",
  whatsapp_number: "",
  timezone: "America/Sao_Paulo",
  working_days: ["mon", "tue", "wed", "thu", "fri"],
  working_hours_start: "09:00",
  working_hours_end: "18:00",
  automations: automationKeys
};

export default function Onboarding() {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [profile, setProfile] = useState(initialProfile);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const update = (patch) => {
    setProfile((current) => ({ ...current, ...patch }));
    if (patch.language) setLanguage(patch.language);
  };

  const steps = useMemo(
    () => [
      { key: "name", question: t("onboarding.q.name"), input: "text", placeholder: t("onboarding.placeholder.name") },
      { key: "company_name", question: t("onboarding.q.company"), input: "text", placeholder: t("onboarding.placeholder.company") },
      { key: "profession", question: t("onboarding.q.profession"), input: "text", placeholder: t("onboarding.placeholder.profession") },
      { key: "country", question: t("onboarding.q.country"), options: [["BR", t("onboarding.option.br")], ["PT", t("onboarding.option.pt")], ["OTHER", t("onboarding.option.other")]] },
      { key: "language", question: t("onboarding.q.language"), options: [["pt-BR", t("onboarding.option.ptbr")], ["en", t("onboarding.option.en")]] },
      { key: "whatsapp_number", question: t("onboarding.q.whatsapp"), input: "tel", placeholder: t("onboarding.placeholder.whatsapp") },
      { key: "working_days", question: t("onboarding.q.days"), multi: days.map((day) => [day, t(`onboarding.day.${day}`)]) },
      { key: "hours", question: t("onboarding.q.hours"), hours: true },
      { key: "automations", question: t("onboarding.q.automations"), multi: automationKeys.map((item) => [item, t(`automation.${item}`)]) }
    ],
    [profile.language]
  );

  const current = steps[step];
  const finish = async () => {
    setSaving(true);
    setErrorMessage("");
    try {
      await api("/onboarding", { method: "POST", body: JSON.stringify(profile) });
      navigate("/dashboard");
    } catch (error) {
      setErrorMessage(error.message || t("onboarding.saveError"));
      setSaving(false);
    }
  };

  const continueStep = () => (step === steps.length - 1 ? finish() : setStep((value) => value + 1));

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
      <section className="rounded-2xl border border-line bg-white p-4 md:p-6">
        <h1 className="mb-5 text-2xl font-bold">{t("onboarding.title")}</h1>
        {errorMessage && <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{errorMessage}</div>}
        <div className="space-y-4">
          {steps.slice(0, step + 1).map((item, index) => (
            <div key={item.key} className="flex flex-col gap-3">
              <div className="max-w-[88%] rounded-xl bg-soft px-4 py-3 text-sm font-medium">{item.question}</div>
              {index === step && (
                <AnswerControl step={item} profile={profile} update={update} continueStep={continueStep} saving={saving} />
              )}
              {index < step && <div className="ml-auto max-w-[88%] rounded-xl bg-primary px-4 py-3 text-sm text-white">{formatAnswer(item, profile)}</div>}
            </div>
          ))}
        </div>
      </section>
      <aside className="card h-fit">
        <h2 className="text-sm font-semibold text-muted">{t("onboarding.preview")}</h2>
        <div className="mt-4 space-y-3 text-sm">
          <PreviewRow label={t("onboarding.q.name")} value={profile.name} />
          <PreviewRow label={t("onboarding.q.company")} value={profile.company_name} />
          <PreviewRow label={t("onboarding.q.profession")} value={profile.profession} />
          <PreviewRow label={t("onboarding.q.whatsapp")} value={profile.whatsapp_number} />
          <PreviewRow label={t("onboarding.q.hours")} value={`${profile.working_hours_start} - ${profile.working_hours_end}`} />
        </div>
      </aside>
    </div>
  );
}

const AnswerControl = ({ step, profile, update, continueStep, saving }) => {
  if (step.options) {
    return (
      <div className="flex flex-wrap gap-2">
        {step.options.map(([value, label]) => (
          <button key={value} className={profile[step.key] === value ? "button-primary" : "button-secondary"} onClick={() => { update({ [step.key]: value }); setTimeout(continueStep, 80); }}>
            {label}
          </button>
        ))}
      </div>
    );
  }

  if (step.multi) {
    const values = profile[step.key];
    return (
      <div>
        <div className="flex flex-wrap gap-2">
          {step.multi.map(([value, label]) => (
            <button
              key={value}
              type="button"
              className={values.includes(value) ? "button-primary" : "button-secondary"}
              onClick={() => update({ [step.key]: values.includes(value) ? values.filter((item) => item !== value) : [...values, value] })}
            >
              {label}
            </button>
          ))}
        </div>
        <button type="button" className="button-primary mt-3" onClick={continueStep} disabled={saving}>{step.key === "automations" ? t("onboarding.finish") : t("onboarding.next")}</button>
      </div>
    );
  }

  if (step.hours) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <input className="field w-32" type="time" value={profile.working_hours_start} onChange={(event) => update({ working_hours_start: event.target.value })} />
        <input className="field w-32" type="time" value={profile.working_hours_end} onChange={(event) => update({ working_hours_end: event.target.value })} />
        <button className="button-primary" onClick={continueStep}>{t("onboarding.next")}</button>
      </div>
    );
  }

  return (
    <form
      className="flex flex-col gap-2 sm:flex-row"
      onSubmit={(event) => {
        event.preventDefault();
        continueStep();
      }}
    >
      <input className="field" type={step.input} placeholder={step.placeholder} value={profile[step.key]} onChange={(event) => update({ [step.key]: event.target.value })} required />
      <button className="button-primary">{t("onboarding.next")}</button>
    </form>
  );
};

const formatAnswer = (step, profile) => {
  if (step.key === "working_days") return profile.working_days.map((day) => t(`onboarding.day.${day}`)).join(", ");
  if (step.key === "automations") return profile.automations.map((item) => t(`automation.${item}`)).join(", ");
  if (step.key === "hours") return `${profile.working_hours_start} - ${profile.working_hours_end}`;
  if (step.options) return step.options.find(([value]) => value === profile[step.key])?.[1] || profile[step.key];
  return profile[step.key];
};

const PreviewRow = ({ label, value }) => (
  <div className="rounded-lg bg-soft p-3">
    <div className="text-xs text-muted">{label}</div>
    <div className="mt-1 font-medium">{value || t("common.pending")}</div>
  </div>
);
