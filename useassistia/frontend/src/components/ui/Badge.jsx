import { t } from "../../i18n";

const tones = {
  new: "bg-soft text-muted",
  warm: "bg-amber-50 text-amber-700",
  hot: "bg-red-50 text-red-700",
  closed: "bg-emerald-50 text-success",
  lost: "bg-zinc-100 text-zinc-500"
};

export const StatusBadge = ({ status }) => (
  <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${tones[status] || tones.new}`}>{t(`status.${status}`)}</span>
);
