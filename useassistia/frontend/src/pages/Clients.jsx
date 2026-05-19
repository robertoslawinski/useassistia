import { Link } from "react-router-dom";
import { StatusBadge } from "../components/ui/Badge";
import { t } from "../i18n";
import { useClients } from "../hooks/useClients";
import { useMemo, useState } from "react";

const statuses = ["all", "new", "warm", "hot", "closed", "lost"];

export default function Clients() {
  const { clients, loading } = useClients();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");

  const filtered = useMemo(
    () =>
      clients.filter((client) => {
        const matchesQuery = `${client.name} ${client.phone} ${client.email || ""}`.toLowerCase().includes(query.toLowerCase());
        const matchesStatus = status === "all" || client.status === status;
        return matchesQuery && matchesStatus;
      }),
    [clients, query, status]
  );

  if (loading) return <div>{t("common.loading")}</div>;

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-2xl font-bold">{t("clients.title")}</h1>
      </header>
      <section className="card">
        <div className="flex flex-col gap-3 md:flex-row">
          <input className="field" placeholder={t("common.search")} value={query} onChange={(event) => setQuery(event.target.value)} />
          <select className="field md:w-48" value={status} onChange={(event) => setStatus(event.target.value)}>
            {statuses.map((item) => <option key={item} value={item}>{item === "all" ? t("clients.filterAll") : t(`status.${item}`)}</option>)}
          </select>
        </div>
        <div className="mt-4 divide-y divide-line">
          {filtered.map((client) => (
            <Link to={`/clients/${client.id}`} key={client.id} className="flex items-center justify-between py-3">
              <div>
                <div className="font-semibold">{client.name}</div>
                <div className="text-sm text-muted">{client.phone}</div>
              </div>
              <StatusBadge status={client.status} />
            </Link>
          ))}
          {!filtered.length && <p className="py-8 text-center text-sm text-muted">{t("common.empty")}</p>}
        </div>
      </section>
    </div>
  );
}
