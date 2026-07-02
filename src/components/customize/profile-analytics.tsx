"use client";

import { useEffect, useState } from "react";
import {
  BarChart3,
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
    <div className="rounded-2xl border border-white/70 bg-white/35 p-3 shadow-sm backdrop-blur-xl">
      <span className="flex size-8 items-center justify-center rounded-xl border border-white/70 bg-white/45 text-ocean">
        <Icon size={15} />
      </span>
      <p className="mt-2 text-xl font-black text-ocean">{value}</p>
      <p className="text-[11px] font-bold leading-tight text-ocean/55">{label}</p>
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
    <section className="glass-card-strong p-4" aria-labelledby="profile-analytics-title">
      <div className="flex items-center gap-2.5">
        <span className="flex size-9 items-center justify-center rounded-xl border border-white/75 bg-white/45 text-ocean shadow-sm">
          <BarChart3 size={17} />
        </span>
        <div>
          <h2 id="profile-analytics-title" className="text-sm font-black text-ocean">
            Estatísticas do perfil
          </h2>
          <p className="text-[11px] font-semibold text-ocean/50">Atualização automática</p>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2">
        <MetricCard icon={Eye} label="Visualizações" value={summary.views.toLocaleString("pt-BR")} />
        <MetricCard icon={MousePointerClick} label="Cliques totais" value={summary.totalClicks.toLocaleString("pt-BR")} />
        <MetricCard icon={TrendingUp} label="CTR" value={`${summary.ctr.toLocaleString("pt-BR")}%`} />
      </div>

      {!hasData && (
        <p className="mt-3 rounded-2xl border border-white/60 bg-white/25 px-3 py-2.5 text-center text-xs font-bold text-ocean/55">
          Ainda não há dados suficientes
        </p>
      )}

      <div className="mt-4 rounded-2xl border border-white/65 bg-white/25 p-3">
        <p className="flex items-center gap-1.5 text-xs font-black text-ocean">
          <Crown size={13} />
          Link mais acessado
        </p>
        {summary.topLink ? (
          <div className="mt-2 flex items-center gap-2.5">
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

      <div className="mt-3 rounded-2xl border border-white/65 bg-white/25 p-3">
        <p className="text-xs font-black text-ocean">Redes mais clicadas</p>
        <div className="mt-2 space-y-2">
          {summary.topSocials.length ? (
            summary.topSocials.map((social, index) => (
              <div key={social.id} className="flex items-center gap-2">
                <span className="w-4 text-[10px] font-black text-ocean/45">{index + 1}º</span>
                <AnalyticsIcon item={social} />
                <span className="min-w-0 flex-1 truncate text-xs font-bold text-ocean">{social.title}</span>
                <span className="text-[10px] font-black text-ocean/50">{social.clicks}</span>
              </div>
            ))
          ) : (
            <p className="text-xs font-semibold text-ocean/45">Sem redes clicadas.</p>
          )}
        </div>
      </div>

      <div className="mt-3 rounded-2xl border border-white/65 bg-white/25 p-3">
        <p className="text-xs font-black text-ocean">Visualizações — últimos 7 dias</p>
        <div className="mt-3 flex h-24 items-end justify-between gap-1.5" aria-label="Gráfico de visualizações dos últimos sete dias">
          {summary.lastSevenDays.map((day) => (
            <div key={day.date} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1">
              <span className="text-[9px] font-black text-ocean/55">{day.views}</span>
              <span
                className="w-full min-h-1 rounded-t-md bg-gradient-to-t from-blue-500 to-cyan-300 shadow-[0_0_10px_rgba(34,211,238,.35)]"
                style={{ height: `${Math.max((day.views / maxViews) * 58, 4)}px` }}
              />
              <span className="text-[8px] font-bold uppercase text-ocean/45">{day.label}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-3 rounded-2xl border border-white/65 bg-white/25 p-3">
        <p className="text-xs font-black text-ocean">Cliques por link</p>
        <div className="mt-3 space-y-2.5">
          {summary.clicksByLink.length ? (
            summary.clicksByLink.map((link) => (
              <div key={link.id}>
                <div className="mb-1 flex items-center justify-between gap-2 text-[10px] font-bold text-ocean/60">
                  <span className="truncate">{link.title}</span>
                  <span>{link.clicks}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-white/35">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-blue-500 shadow-[0_0_8px_rgba(14,165,233,.4)]"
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
    </section>
  );
}
