import { t } from "../i18n";

const plans = [
  ["billing.free", "0", "billing.feature.free"],
  ["billing.basic", "19", "billing.feature.basic"],
  ["billing.pro", "49", "billing.feature.pro"],
  ["billing.agency", "149", "billing.feature.agency"]
];

export default function Billing() {
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">{t("billing.title")}</h1>
      <div className="grid gap-4 md:grid-cols-4">
        {plans.map(([name, price, feature]) => (
          <div className="card" key={name}>
            <h2 className="font-semibold">{t(name)}</h2>
            <div className="mt-3 text-3xl font-bold">€{price}</div>
            <p className="mt-2 text-sm text-muted">{t(feature)}</p>
            <button className="button-secondary mt-5 w-full">{t("billing.manage")}</button>
          </div>
        ))}
      </div>
    </div>
  );
}
