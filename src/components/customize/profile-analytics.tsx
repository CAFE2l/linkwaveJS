"use client";

import { useEffect, useState } from "react";
import {
  BarChart3,
  ChevronDown,
  Crown,
  Eye,
  Link2,
  MousePointerClick,
  TrendingUp,
} from "lucide-react";
import type { ProfileAnalyticsSummary } from "@/lib/analytics/profile-summary";

function MetricCard({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Eye;
  label: string;
  value: string;
}) {
  return (
    <div className="flex min-w-0 flex-col items-center rounded-xl border border-white/70 bg-white/35 p-2 text-center shadow-sm backdrop-blur-xl">
      <span className="flex size-6 items-center justify-center rounded-lg border border-white/70 bg-white/45 text-ocean">
        <Icon size={12} />
      </span>
      <p className="mt-1.5 truncate text-base font-black leading-none text-ocean" title={value}>
        {value}
      </p>
      <p className="mt-1 truncate text-[9px] font-bold leading-none text-ocean/55" title={label}>
        {label}
      </p>
    </div>
  );
}

function AnalyticsIcon({
  item,
}: {
  item: NonNullable<ProfileAnalyticsSummary["topLink"]>;
}) {
  const source =
    item.isCustomIcon && item.iconBlob
      ? item.iconBlob
      : item.icone || item.icon
        ? `/imgs/icons/links/${item.icone || item.icon}.png`
        : null;

  return (
    <span className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/70 bg-white/45">
      {source ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={source}
          alt=""
          className="size-6 object-contain"
          onError={(event) => {
            event.currentTarget.style.display = "none";
          }}
        />
      ) : (
        <Link2 size={15} className="text-ocean/55" />
      )}
    </span>
  );
}

export function ProfileAnalytics({
  initialSummary,
}: {
  initialSummary: ProfileAnalyticsSummary;
}) {
  const [summary, setSummary] = useState(initialSummary);

  useEffect(() => {
    const refresh = async () => {
      const response = await fetch("/api/analytics/summary", {
        cache: "no-store",
      }).catch(() => null);
      if (!response?.ok) return;
      const result = await response.json();
      if (result.ok) setSummary(result.summary);
    };
    const timer = window.setInterval(refresh, 30_000);
    return () => window.clearInterval(timer);
  }, []);

  const maxViews = Math.max(...summary.lastSevenDays.map((day) => day.views), 1);
  const maxClicks = Math.max(...summary.clicksByLink.map((link) => link.clicks), 1);
  const hasData = summary.views > 0 || summary.totalClicks > 0;

  return (
    <section className="glass-card-strong min-w-0 p-3.5" aria-labelledby="profile-analytics-title">
      <div className="flex items-center gap-2.5">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-xl border border-white/75 bg-white/45 text-ocean shadow-sm">
          <BarChart3 size={15} />
        </span>
        <div className="min-w-0">
          <h2 id="profile-analytics-title" className="truncate text-sm font-black text-ocean">
            Estatísticas do perfil
          </h2>
          <p className="truncate text-[10px] font-semibold text-ocean/50">Atualização automática</p>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-3 gap-1.5">
        <MetricCard icon={Eye} label="Views" value={summary.views.toLocaleString("pt-BR")} />
        <MetricCard icon={MousePointerClick} label="Cliques" value={summary.totalClicks.toLocaleString("pt-BR")} />
        <MetricCard icon={TrendingUp} label="CTR" value={`${summary.ctr.toLocaleString("pt-BR")}%`} />
      </div>

      {!hasData && (
        <p className="mt-3 rounded-2xl border border-white/60 bg-white/25 px-3 py-2.5 text-center text-xs font-bold text-ocean/55">
          Ainda não há dados suficientes
        </p>
      )}

      <div className="mt-3 rounded-xl border border-white/65 bg-white/25 p-2.5">
        <p className="flex items-center gap-1.5 text-xs font-black text-ocean">
          <Crown size={13} />
          Link mais acessado
        </p>
        {summary.topLink ? (
          <div className="mt-2 flex min-w-0 items-center gap-2">
            <AnalyticsIcon item={summary.topLink} />
            <div className="min-w-0">
              <p className="truncate text-xs font-black text-ocean">{summary.topLink.title}</p>
              <p className="text-[11px] font-semibold text-ocean/50">
                {summary.topLink.clicks.toLocaleString("pt-BR")} clique(s)
              </p>
            </div>
          </div>
        ) : (
          <p className="mt-2 text-xs font-semibold text-ocean/45">Nenhum clique registrado.</p>
        )}
      </div>

      <details className="group mt-3 overflow-hidden rounded-xl border border-white/65 bg-white/20">
        <summary className="flex cursor-pointer list-none items-center justify-between px-3 py-2.5 text-xs font-black text-ocean marker:hidden [&::-webkit-details-marker]:hidden">
          Ver detalhes
          <ChevronDown size={14} className="transition group-open:rotate-180" />
        </summary>
        <div className="space-y-3 border-t border-white/45 p-2.5">
          <div>
            <p className="text-xs font-black text-ocean">Redes mais clicadas</p>
            <div className="mt-2 space-y-2">
              {summary.topSocials.length ? (
                summary.topSocials.map((social, index) => (
                  <div key={social.id} className="flex min-w-0 items-center gap-2">
                    <span className="w-4 shrink-0 text-[10px] font-black text-ocean/45">{index + 1}º</span>
                    <AnalyticsIcon item={social} />
                    <span className="min-w-0 flex-1 truncate text-xs font-bold text-ocean">{social.title}</span>
                    <span className="shrink-0 text-[10px] font-black text-ocean/50">{social.clicks}</span>
                  </div>
                ))
              ) : (
                <p className="text-xs font-semibold text-ocean/45">Sem redes clicadas.</p>
              )}
            </div>
          </div>

          <div className="rounded-xl border border-white/50 bg-white/20 p-2.5">
            <p className="truncate text-[11px] font-black text-ocean">Visualizações — 7 dias</p>
            <div className="mt-2 flex h-20 items-end justify-between gap-1" aria-label="Gráfico de visualizações dos últimos sete dias">
              {summary.lastSevenDays.map((day) => (
                <div key={day.date} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1">
                  <span className="text-[8px] font-black text-ocean/55">{day.views}</span>
                  <span
                    className="min-h-1 w-full rounded-t bg-gradient-to-t from-blue-500 to-cyan-300"
                    style={{ height: `${Math.max((day.views / maxViews) * 48, 4)}px` }}
                  />
                  <span className="text-[7px] font-bold uppercase text-ocean/45">{day.label}</span>
                </div>
              ))}
            </div>
          </div>

          <div>
            <p className="text-xs font-black text-ocean">Cliques por link</p>
            <div className="mt-2 space-y-2">
              {summary.clicksByLink.length ? (
                summary.clicksByLink.map((link) => (
                  <div key={link.id}>
                    <div className="mb-1 flex min-w-0 items-center justify-between gap-2 text-[10px] font-bold text-ocean/60">
                      <span className="min-w-0 truncate">{link.title}</span>
                      <span className="shrink-0">{link.clicks}</span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-white/35">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-blue-500"
                        style={{ width: `${Math.max((link.clicks / maxClicks) * 100, 4)}%` }}
                      />
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-xs font-semibold text-ocean/45">Nenhum clique registrado.</p>
              )}
            </div>
          </div>
        </div>
      </details>
    </section>
  );
}
