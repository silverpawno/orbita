"use client";

import { Download, FileText, ImagePlus, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { dataURL, formatBytes, optimizeImage, PROFILE_IMAGES } from "@/lib/media";
import type { Attachment } from "@/lib/store";
import { useOrbita } from "./provider";

export type ProfileImages = { avatar?: string; banner?: string };

export function uploadError(error: unknown, t: ReturnType<typeof useOrbita>["t"]) {
  const code = error instanceof Error ? error.message : "";
  return code === "too-large" ? t("Файл больше 3 МБ. Выбери файл поменьше.", "This file exceeds 3 MB. Choose a smaller file.")
    : code === "empty-file" ? t("Файл пуст.", "This file is empty.")
    : t("Не удалось открыть изображение. Попробуй PNG, JPEG или WebP.", "Could not open this image. Try PNG, JPEG, or WebP.");
}

export function useBlobURL(blob?: Blob, key?: string) {
  const [result, setResult] = useState<{ blob?: Blob; key?: string; url: string }>();
  useEffect(() => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    setResult({ blob, key, url });
    return () => URL.revokeObjectURL(url);
  }, [blob, key]);
  return result && result.blob === blob && result.key === key ? result.url : undefined;
}

export function ImageSettings({ images, update, busy, setBusy }: {
  images: ProfileImages;
  update: (field: keyof ProfileImages, url?: string) => void;
  busy: boolean;
  setBusy: (value: boolean) => void;
}) {
  const { t } = useOrbita();
  const [error, setError] = useState("");
  const id = useId();
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  async function choose(field: keyof ProfileImages, file?: File) {
    if (!file || busy) return;
    setError("");
    setBusy(true);
    try {
      const encoded = await dataURL(await optimizeImage(file, PROFILE_IMAGES[field]));
      if (mounted.current) update(field, encoded);
    } catch (error) {
      if (mounted.current) setError(uploadError(error, t));
    } finally {
      if (mounted.current) setBusy(false);
    }
  }

  return <fieldset className="image-settings">
    <legend>{t("Оформление профиля", "Profile appearance")}</legend>
    <p className="hint">{t("До 3 МБ на изображение. Мы уменьшим размер автоматически.", "Up to 3 MB per image. Images are resized automatically.")}</p>
    <div className="profile-upload-grid">
      {(["avatar", "banner"] as const).map(field => {
        const label = field === "avatar" ? t("Аватарка", "Avatar") : t("Шапка профиля", "Profile cover");
        return <div key={field} className="image-picker">
          <div className={`image-sample ${field}`}>{images[field]
            ? <img src={images[field]} alt="" /> : <ImagePlus size={22} aria-hidden />}</div>
          <label htmlFor={`${id}-${field}`}>{label}</label>
          <input id={`${id}-${field}`} type="file" name={field + "File"} disabled={busy} accept="image/*"
            onChange={event => { const file = event.currentTarget.files?.[0]; event.currentTarget.value = ""; void choose(field, file); }} />
          {images[field] && <button type="button" className="text-link" disabled={busy} onClick={() => update(field)}><X size={14} aria-hidden />{t("Убрать", "Remove")}</button>}
        </div>;
      })}
    </div>
    {busy && <p className="hint" role="status">{t("Оптимизируем изображение…", "Optimizing the image…")}</p>}
    {error && <p className="error" role="alert">{error}</p>}
  </fieldset>;
}

export function AttachmentView({ file }: { file: Attachment }) {
  const { db, t } = useOrbita();
  const path = `/api/files/${encodeURIComponent(file.id)}/`;
  return <div className="attachment">
    {file.kind === "photo" && <img className="attachment-photo" src={path} alt={file.name} loading="lazy" referrerPolicy="no-referrer" />}
    <div className="attachment-info">
      <FileText size={18} aria-hidden /><div><strong>{file.name}</strong><small>{formatBytes(file.bytes, db.language)}</small></div>
      <a className="attachment-download" href={path + "?download=1"} download={file.name}><Download size={16} aria-hidden />{t("Скачать", "Download")}</a>
    </div>
  </div>;
}
