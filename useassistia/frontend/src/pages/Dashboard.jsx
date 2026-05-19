import { useEffect, useState } from "react";
import { StatusBadge } from "../components/ui/Badge";
import { t } from "../i18n";
import { api } from "../services/api";

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    api("/dashboard").then(setData).catch((error) => setErrorMessage(error.message));
  }, []);

  if (errorMessage) return <div className="card text-sm text-red-700">{errorMessage}</div>;
  if (!data) return <div>{t("common.loading")}</div>;

  const metrics = [
    [t("dashboard.messagesReplied"), data.metrics.messagesReplied],
    [t("dashboard.activeClients"), data.metrics.activeClients],
    [t("dashboard.appointmentsToday"), data.metrics.appointmentsToday],
    [t("dashboard.responseRate"), data.metrics.responseRate]
  ];

  return (
    <div className="space-y-5">
      <header className="flex items-center justify-between">
        <div>
          <p className="text-sm text-muted">{data.profile.company_name || "UseAssistIA"}</p>
          <h1 className="text-2xl font-bold">{data.profile.name}</h1>
        </div>
        <div className="flex items-center gap-3">
          <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-success">{t("dashboard.assistantActive")}</span>
          <div className="grid h-10 w-10 place-items-center rounded-full bg-primary text-sm font-bold text-white">{data.profile.name?.slice(0, 1)}</div>
        </div>
      </header>

      <section className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {metrics.map(([label, value]) => (
          <div className="card" key={label}>
            <div className="text-2xl font-bold">{value}</div>
            <div className="mt-1 text-sm text-muted">{label}</div>
          </div>
        ))}
      </section>

      <section className="card border-l-4 border-l-primary">
        <h2 className="text-sm font-semibold text-muted">{t("dashboard.hotAlert")}</h2>
        {data.hottestClient ? (
          <div className="mt-2 flex items-center justify-between">
            <div>
              <div className="font-semibold">{data.hottestClient.name}</div>
              <div className="text-sm text-muted">{data.hottestClient.phone}</div>
            </div>
            <StatusBadge status={data.hottestClient.status} />
          </div>
        ) : (
          <p className="mt-2 text-sm text-muted">{t("dashboard.noHotAlert")}</p>
        )}
      </section>

      <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
        <section className="card">
          <h2 className="font-semibold">{t("dashboard.priorityClients")}</h2>
          <div className="mt-4 space-y-3">
            {data.priorityClients.map((client) => (
              <div key={client.id} className="flex items-center justify-between rounded-lg border border-line p-3">
                <div>
                  <div className="font-medium">{client.name}</div>
                  <div className="text-sm text-muted">{client.notes || client.phone}</div>
                </div>
                <StatusBadge status={client.status} />
              </div>
            ))}
            {!data.priorityClients.length && <p className="text-sm text-muted">{t("common.empty")}</p>}
          </div>
        </section>

        <aside className="space-y-5">
          <section className="card">
            <h2 className="font-semibold">{t("dashboard.agenda")}</h2>
            <div className="mt-4 space-y-3">
              {data.agenda.map((item) => (
                <div key={item.id} className="rounded-lg bg-soft p-3 text-sm">
                  <div className="font-semibold">{new Date(item.scheduled_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} · {item.clients?.name}</div>
                  <div className="text-muted">{item.location || item.title}</div>
                </div>
              ))}
              {!data.agenda.length && <p className="text-sm text-muted">{t("common.empty")}</p>}
            </div>
          </section>
          <section className="card">
            <h2 className="font-semibold">{t("dashboard.automations")}</h2>
            <div className="mt-4 grid gap-3 text-sm">
              <Auto label={t("dashboard.messagesSent")} value={data.automations.messagesSent} />
              <Auto label={t("dashboard.remindersSent")} value={data.automations.remindersSent} />
              <Auto label={t("dashboard.followUpsSent")} value={data.automations.followUpsSent} />
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}

const Auto = ({ label, value }) => <div className="flex justify-between rounded-lg bg-soft p-3"><span>{label}</span><strong>{value}</strong></div>;
