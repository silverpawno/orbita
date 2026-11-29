"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { request } from "@/lib/api";
import { useOrbita } from "@/components/provider";

export default function ResetPage() {
  const { t, user, ready, flash } = useOrbita();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const values = new FormData(event.currentTarget);
    const password = String(values.get("password") ?? "");
    if (password !== values.get("confirm")) {
      setError(t("Пароли не совпадают.", "The passwords don't match."));
      return;
    }
    setBusy(true);
    setError("");
    try {
      await request("/api/account/", { mode: "reset", password });
      flash(t("Пароль обновлён.", "Password updated."));
      router.replace("/dashboard/");
    } catch {
      setError(t("Не удалось обновить пароль. Запроси новую ссылку.", "Could not update your password. Request a new link."));
    } finally { setBusy(false); }
  }

  return <main className="wrap page-space"><section className="preview-sheet">
    <h1>{t("Новый пароль", "New password")}</h1>
    {ready && user ? <form className="form" onSubmit={submit}>
      <label>{t("Пароль", "Password")}<input type="password" name="password" autoComplete="new-password" minLength={8} maxLength={128} required /></label>
      <label>{t("Повтори пароль", "Confirm password")}<input type="password" name="confirm" autoComplete="new-password" minLength={8} maxLength={128} required /></label>
      {error && <p role="alert" className="error">{error}</p>}
      <button className="button primary" type="submit" disabled={busy}>{t("Сохранить пароль", "Save password")}</button>
    </form> : <p>{ready ? t("Открой ссылку из письма для восстановления пароля.", "Open the password recovery link from your email.") : t("Проверяем ссылку…", "Checking your link…")}</p>}
  </section></main>;
}
