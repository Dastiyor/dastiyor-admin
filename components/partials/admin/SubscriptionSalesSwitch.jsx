"use client";

import React, { useEffect, useState } from "react";
import Card from "@/components/ui/Card";
import Switch from "@/components/ui/Switch";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import { useTranslation } from "@/context/LanguageContext";
import { toast } from "react-toastify";

const ENDPOINT = "/api/settings/subscriptions";

// Where plans are on sale: the iPhone app, and the website with Android. The web
// app reads these from SystemSetting["subscriptions"] (apps/web/lib/
// subscription-sales.ts there); only false switches sales off, so nothing saved
// means on. A value saved before there were two switches holds salesEnabled.
const SWITCHES = [
  { key: "iosSalesEnabled", label: "ios", confirm: "confirmOffIos" },
  { key: "webAndroidSalesEnabled", label: "webAndroid", confirm: "confirmOffWebAndroid" },
];

export default function SubscriptionSalesSwitch() {
  const { t } = useTranslation();
  const confirm = useConfirm();
  // null until the saved values are known: a guessed switch could be saved over them.
  const [sales, setSales] = useState(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const res = await fetch(ENDPOINT, { credentials: "include", cache: "no-store" });
        if (!res.ok) throw new Error(res.statusText);
        const json = await res.json();
        if (!cancelled) {
          setSales(Object.fromEntries(SWITCHES.map(({ key }) => [key, (json[key] ?? json.salesEnabled) !== false])));
        }
      } catch {
        if (!cancelled) setLoadFailed(true);
      }
    }
    load();
    return () => { cancelled = true; };
  }, []);

  const toggle = async ({ key, confirm: confirmKey }) => {
    const on = !sales[key];
    if (!on && !(await confirm({ message: t(`subscriptions.sales.${confirmKey}`), danger: true }))) return;
    const next = { ...sales, [key]: on };
    setSaving(true);
    try {
      // The whole value is replaced, so both switches are always sent.
      const res = await fetch(ENDPOINT, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(next),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || res.statusText);
      setSales(next);
      toast.success(t(on ? "subscriptions.sales.turnedOn" : "subscriptions.sales.turnedOff"));
    } catch (e) {
      toast.error(e.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card title={t("subscriptions.sales.title")} className="mb-5">
      {loadFailed ? (
        <p className="text-danger-500 text-sm">{t("subscriptions.sales.loadFailed")}</p>
      ) : sales === null ? (
        <p className="text-slate-500 text-sm">{t("common.loading")}</p>
      ) : (
        <div className="space-y-4">
          {SWITCHES.map((item) => (
            <div key={item.key}>
              <p className="font-medium text-sm mb-2">{t(`subscriptions.sales.${item.label}`)}</p>
              <Switch
                value={sales[item.key]}
                onChange={() => toggle(item)}
                disabled={saving}
                activeClass="bg-success-500"
                label={t(sales[item.key] ? "subscriptions.sales.on" : "subscriptions.sales.off")}
              />
            </div>
          ))}
        </div>
      )}
      <ul className="list-disc pl-5 mt-4 space-y-1 text-slate-500 dark:text-slate-400 text-sm">
        <li>{t("subscriptions.sales.hintOff")}</li>
        <li>{t("subscriptions.sales.hintLimit")}</li>
        <li>{t("subscriptions.sales.hintPaid")}</li>
        <li>{t("subscriptions.sales.hintReview")}</li>
      </ul>
    </Card>
  );
}
