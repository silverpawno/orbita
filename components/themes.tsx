"use client";

import { ChevronDown, Moon, MoonStar, Snowflake, Sun } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { THEMES, type Theme } from "@/lib/theme";
import { useOrbita } from "./provider";

export function ThemePicker() {
  const { db, t, mutate, flash } = useOrbita();
  const [expanded, setExpanded] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!expanded) return;
    function outside(event: PointerEvent) {
      if (event.target instanceof Node && !panel.current?.contains(event.target)) setExpanded(false);
    }
    function escape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setExpanded(false);
      toggle.current?.focus();
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [expanded]);

  const names: Record<Theme, string> = {
    light: t("Светлая", "Default Light"), dark: t("Тёмная", "Dark Mode"),
    halloween: t("Хэллоуин", "Halloween Edition"), winter: t("Новый год / Зима", "New Year / Winter"),
  };
  const icons = { light: Sun, dark: Moon, halloween: MoonStar, winter: Snowflake };
  const next = db.theme === "light" ? "dark" : "light";

  async function select(theme: Theme) {
    try {
      await mutate({ type: "preferences", theme });
      setExpanded(false);
    } catch {
      flash(t("Не удалось сохранить тему.", "Could not save your theme."));
    }
  }

  return <div className="theme-picker" ref={panel}>
    <button type="button" className="theme-toggle" onClick={() => select(next)} aria-label={t(`Включить тему: ${names[next]}`, `Switch to ${names[next]}`)} title={names[db.theme]}>
      {db.theme === "light" ? <Moon size={16} aria-hidden /> : <Sun size={16} aria-hidden />}
    </button>
    <button type="button" ref={toggle} className="theme-options" aria-expanded={expanded} aria-controls="theme-options"
      onClick={() => setExpanded(value => !value)} aria-label={t("Темы оформления", "Appearance themes")}>
      <ChevronDown size={14} aria-hidden />
    </button>
    {expanded && <div id="theme-options" className="theme-menu" aria-label={t("Выбрать тему", "Choose a theme")}>
      {THEMES.map(theme => {
        const Icon = icons[theme];
        return <button type="button" key={theme} aria-pressed={db.theme === theme} onClick={() => { select(theme); toggle.current?.focus(); }}>
          <span className={`theme-swatch ${theme}`}><Icon size={16} aria-hidden /></span>{names[theme]}
          {theme === "halloween" && <span aria-hidden>🎃</span>}{theme === "winter" && <span aria-hidden>❄️</span>}
        </button>;
      })}
    </div>}
  </div>;
}

type Particle = { x: number; y: number; depth: number; phase: number; speed: number };

export function SeasonalEffects({ theme }: { theme: Theme }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (theme !== "winter" && theme !== "halloween") return;
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const winter = theme === "winter";
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const bat = new Path2D("M0 6 Q-6 2 -9 -3 Q-17 -7 -28 -1 Q-20 -1 -19 7 Q-14 3 -10 10 Q-6 7 -3 12 L0 10 L3 12 Q6 7 10 10 Q14 3 19 7 Q20 -1 28 -1 Q17 -7 9 -3 Q6 2 0 6 Z");
    const flakes = Array.from({ length: winter ? 115 : 49 }, (_, index): Particle => ({
      x: Math.random(), y: Math.random(), depth: .22 + Math.random() * .78,
      phase: Math.random() * Math.PI * 2, speed: index < 7 ? .018 + Math.random() * .015 : .007 + Math.random() * .041,
    }));
    let width = 0, height = 0, frame = 0, previous = 0, elapsed = 0;

    function render() {
      if (!ctx) return;
      ctx.clearRect(0, 0, width, height);
      if (!winter) {
        const glow = ctx.createLinearGradient(0, height * .7, 0, height);
        glow.addColorStop(0, "transparent");
        glow.addColorStop(.68, "rgba(135,57,191,.075)");
        glow.addColorStop(1, "rgba(101,38,128,.12)");
        ctx.fillStyle = glow;
        ctx.fillRect(0, height * .65, width, height * .35);
      }
      for (const [index, dot] of flakes.entries()) {
        const x = ((dot.x + Math.sin(elapsed * .55 + dot.phase) * (winter ? .022 : .055)) % 1 + 1) % 1 * width;
        const y = dot.y * height;
        if (!winter && index < 7) {
          const scale = .30 + dot.depth * .56;
          ctx.save();
          ctx.translate(x, y);
          ctx.scale(scale, scale * (.62 + Math.sin(elapsed * 7 + dot.phase) * .32));
          ctx.fillStyle = "rgba(38,16,54,.88)";
          ctx.strokeStyle = "rgba(196,124,251,.38)";
          ctx.lineWidth = .8;
          ctx.fill(bat);
          ctx.stroke(bat);
          ctx.restore();
          continue;
        }
        ctx.beginPath();
        ctx.arc(x, y, winter ? .55 + dot.depth ** 2 * 2.6 : .5 + dot.depth * 1.25, 0, Math.PI * 2);
        ctx.fillStyle = winter ? `rgba(222,247,255,${.24 + dot.depth * .58})` : `rgba(255,140,53,${dot.depth * .48})`;
        ctx.fill();
      }
    }

    function animate(now: number) {
      const dt = previous ? Math.min(.05, (now - previous) / 1000) : 0;
      previous = now;
      elapsed += dt;
      for (const [index, dot] of flakes.entries()) {
        if (!winter && index < 7) {
          dot.x = (dot.x + dt * dot.speed) % 1;
        } else {
          dot.y = (dot.y + (winter ? 1 : -1) * dt * dot.speed * dot.depth + 1) % 1;
        }
      }
      render();
      frame = requestAnimationFrame(animate);
    }

    function size() {
      if (!canvas || !ctx) return;
      width = window.innerWidth;
      height = window.innerHeight;
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      render();
    }

    function start() {
      cancelAnimationFrame(frame);
      previous = 0;
      if (!motion.matches && document.visibilityState === "visible") frame = requestAnimationFrame(animate);
      else render();
    }
    size();
    start();
    window.addEventListener("resize", size);
    motion.addEventListener("change", start);
    document.addEventListener("visibilitychange", start);
    return () => {
      window.removeEventListener("resize", size);
      motion.removeEventListener("change", start);
      document.removeEventListener("visibilitychange", start);
      cancelAnimationFrame(frame);
    };
  }, [theme]);

  if (theme !== "winter" && theme !== "halloween") return null;
  return <div className={`seasonal-effects ${theme}`} aria-hidden>
    <canvas ref={ref} />
    {theme === "halloween" && <><div className="pumpkin-glow left"><i /><b /></div><div className="pumpkin-glow right"><i /><b /></div></>}
  </div>;
}
