"use client";

import React, { useEffect, useState } from "react";
import Card from "@/components/ui/Card";
import Switch from "@/components/ui/Switch";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import { useTranslation } from "@/context/LanguageContext";
import { toast } from "react-toastify";

const ENDPOINT = "/api/settings/subscriptions";

// Whether the app and website sell plans. The web app reads this from
// SystemSetting["subscriptions"] (apps/web/lib/subscription-sales.ts there);
// only salesEnabled: false switches sales off, so nothing saved means on.
export default function SubscriptionSalesSwitch() {
  const { t } = useTranslation();
  const confirm = useConfirm();
  // null until the saved value is known: a guessed switch could be saved over it.
  const [enabled, setEnabled] = useState(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const res = await fetch(ENDPOINT, { credentials: "include", cache: "no-store" });
        if (!res.ok) throw new Error(res.statusText);
        const json = await res.json();
        if (!cancelled) setEnabled(json.salesEnabled !== false);
      } catch {
        if (!cancelled) setLoadFailed(true);
      }
    }
    load();
    return () => { cancelled = true; };
  }, []);

  const toggle = async () => {
    const next = !enabled;
    if (!next && !(await confirm({ message: t("subscriptions.sales.confirmOff"), danger: true }))) return;
    setSaving(true);
    try {
      const res = await fetch(ENDPOINT, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ salesEnabled: next }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || res.statusText);
      setEnabled(next);
      toast.success(t(next ? "subscriptions.sales.turnedOn" : "subscriptions.sales.turnedOff"));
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
      ) : enabled === null ? (
        <p className="text-slate-500 text-sm">{t("common.loading")}</p>
      ) : (
        <Switch
          value={enabled}
          onChange={toggle}
          disabled={saving}
          activeClass="bg-success-500"
          label={t(enabled ? "subscriptions.sales.on" : "subscriptions.sales.off")}
        />
      )}
      <ul className="list-disc pl-5 mt-4 space-y-1 text-slate-500 dark:text-slate-400 text-sm">
        <li>{t("subscriptions.sales.hintOff")}</li>
        <li>{t("subscriptions.sales.hintPaid")}</li>
        <li>{t("subscriptions.sales.hintReview")}</li>
      </ul>
    </Card>
  );
}
