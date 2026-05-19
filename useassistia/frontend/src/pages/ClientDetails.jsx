import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { StatusBadge } from "../components/ui/Badge";
import { t } from "../i18n";
import { api } from "../services/api";

const statuses = ["new", "warm", "hot", "closed", "lost"];

export default function ClientDetails() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [notes, setNotes] = useState("");
  const [status, setStatus] = useState("new");

  useEffect(() => {
    api(`/clients/${id}`).then((result) => {
      setData(result);
      setNotes(result.client.notes || "");
      setStatus(result.client.status);
    });
  }, [id]);

  const save = async () => {
    const result = await api(`/clients/${id}`, { method: "PATCH", body: JSON.stringify({ notes, status }) });
    setData((current) => ({ ...current, client: result.client }));
  };

  if (!data) return <div>{t("common.loading")}</div>;

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
      <section className="card">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-bold">{data.client.name}</h1>
            <p className="text-sm text-muted">{data.client.phone}</p>
          </div>
          <StatusBadge status={data.client.status} />
        </div>
        <h2 className="mt-6 font-semibold">{t("clients.conversation")}</h2>
        <div className="mt-4 space-y-3">
          {data.messages.map((message) => (
            <div key={message.id} className={`max-w-[86%] rounded-xl px-4 py-3 text-sm ${message.direction === "outbound" ? "ml-auto bg-primary text-white" : "bg-soft"}`}>
              {message.content}
            </div>
          ))}
          {!data.messages.length && <p className="text-sm text-muted">{t("common.empty")}</p>}
        </div>
        <div className="mt-5 flex gap-2">
          <input className="field" placeholder={t("clients.quickReply")} />
          <button className="button-primary">{t("clients.send")}</button>
        </div>
      </section>
      <aside className="card h-fit">
        <label className="text-sm font-semibold">{t("clients.updateStatus")}</label>
        <select className="field mt-2" value={status} onChange={(event) => setStatus(event.target.value)}>
          {statuses.map((item) => <option key={item} value={item}>{t(`status.${item}`)}</option>)}
        </select>
        <label className="mt-5 block text-sm font-semibold">{t("clients.notes")}</label>
        <textarea className="field mt-2 min-h-36" value={notes} onChange={(event) => setNotes(event.target.value)} />
        <button className="button-primary mt-4 w-full" onClick={save}>{t("common.save")}</button>
      </aside>
    </div>
  );
}
