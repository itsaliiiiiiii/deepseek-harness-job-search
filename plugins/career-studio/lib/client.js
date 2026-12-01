window.__ModuleLoader__.load({
  id: "@ali/dsh-career-studio",
  factory: (require) => {
    const module = { exports: {} };
    const exports = module.exports;
    Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });

    const React = require("react");
    const h = React.createElement;
    const { useCallback, useEffect, useRef, useState } = React;

    const API = "/api/career-studio";
    const PANEL_ID = "career-studio";
    const POLL_MS = 3000;
    const inject = ["slots", "layout"];

    const STATUS_FALLBACK = [
      { id: "a_postuler", label: "À postuler", tone: "neutral" },
      { id: "postule", label: "Postulé", tone: "info" },
      { id: "relance", label: "Relancé", tone: "warn" },
      { id: "entretien", label: "Entretien", tone: "accent" },
      { id: "offre", label: "Offre reçue", tone: "success" },
      { id: "refuse", label: "Refusé", tone: "danger" },
      { id: "clos", label: "Clôturé", tone: "muted" },
    ];

    const STYLE_CSS = [
      ".dsh-career{--career-accent:var(--dsw-alias-brand-primary,#3b6cf6);height:100%;display:flex;flex-direction:column;min-height:0;background:var(--dsw-alias-bg-base,#fff);color:var(--dsw-alias-label-primary,#16181d);font-family:inherit;}",
      ".dsh-career *{box-sizing:border-box;}",
      ".dsh-career-head{display:flex;align-items:flex-end;justify-content:space-between;gap:16px;padding:20px 24px 14px;border-bottom:1px solid var(--dsw-alias-border-l2,rgba(0,0,0,.08));}",
      ".dsh-career-title{margin:0;font-size:19px;font-weight:650;letter-spacing:-.01em;display:flex;align-items:center;gap:9px;}",
      ".dsh-career-sub{margin:4px 0 0;font-size:12.5px;color:var(--dsw-alias-label-tertiary,#7a8190);}",
      ".dsh-career-body{flex:1;min-height:0;display:grid;grid-template-columns:318px minmax(0,1fr);}",
      ".dsh-career-list{border-right:1px solid var(--dsw-alias-border-l2,rgba(0,0,0,.08));display:flex;flex-direction:column;min-height:0;background:var(--dsw-alias-bg-layer-1,#fafbfc);}",
      ".dsh-career-list-top{display:flex;gap:8px;padding:12px;border-bottom:1px solid var(--dsw-alias-border-l1,rgba(0,0,0,.05));}",
      ".dsh-career-search{flex:1;min-width:0;height:32px;border-radius:8px;border:1px solid var(--dsw-alias-border-l2,rgba(0,0,0,.1));background:var(--dsw-alias-bg-base,#fff);padding:0 10px;font:inherit;font-size:12.5px;color:inherit;outline:none;}",
      ".dsh-career-search:focus{border-color:var(--career-accent);}",
      ".dsh-career-items{flex:1;overflow:auto;padding:8px;display:flex;flex-direction:column;gap:6px;}",
      ".dsh-career-item{appearance:none;border:1px solid transparent;background:transparent;text-align:left;border-radius:10px;padding:10px 11px;cursor:pointer;display:flex;flex-direction:column;gap:4px;color:inherit;font:inherit;width:100%;}",
      ".dsh-career-item:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(0,0,0,.045));}",
      ".dsh-career-item[data-active='true']{background:var(--dsw-alias-bg-base,#fff);border-color:var(--dsw-alias-border-l2,rgba(0,0,0,.1));box-shadow:0 1px 2px rgba(0,0,0,.04);}",
      ".dsh-career-item-top{display:flex;align-items:center;gap:8px;justify-content:space-between;}",
      ".dsh-career-item-company{font-size:13px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}",
      ".dsh-career-item-title{font-size:12px;color:var(--dsw-alias-label-secondary,#5b6472);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}",
      ".dsh-career-item-meta{display:flex;align-items:center;gap:6px;font-size:11px;color:var(--dsw-alias-label-caption,#8b93a1);}",
      ".dsh-career-detail{min-height:0;overflow:auto;padding:18px 24px 40px;}",
      ".dsh-career-empty{height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;text-align:center;color:var(--dsw-alias-label-tertiary,#7a8190);padding:40px;}",
      ".dsh-career-empty h3{margin:0;font-size:15px;color:var(--dsw-alias-label-primary,#16181d);}",
      ".dsh-career-empty p{margin:0;font-size:12.5px;max-width:340px;line-height:1.5;}",
      ".dsh-career-btn{appearance:none;border:1px solid var(--dsw-alias-border-l2,rgba(0,0,0,.12));background:var(--dsw-alias-bg-base,#fff);color:inherit;font:inherit;font-size:12.5px;font-weight:550;height:32px;padding:0 12px;border-radius:8px;display:inline-flex;align-items:center;gap:6px;cursor:pointer;white-space:nowrap;}",
      ".dsh-career-btn:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(0,0,0,.045));}",
      ".dsh-career-btn:disabled{opacity:.5;cursor:default;}",
      ".dsh-career-btn-primary{background:var(--career-accent);border-color:transparent;color:#fff;}",
      ".dsh-career-btn-primary:hover{filter:brightness(1.06);background:var(--career-accent);}",
      ".dsh-career-btn-ghost{border-color:transparent;background:transparent;}",
      ".dsh-career-btn-danger{color:var(--dsw-alias-state-error-primary,#cf3535);}",
      ".dsh-career-btn-sm{height:27px;font-size:11.5px;padding:0 9px;border-radius:7px;}",
      ".dsh-career-pill{display:inline-flex;align-items:center;gap:5px;height:20px;padding:0 8px;border-radius:999px;font-size:10.5px;font-weight:600;letter-spacing:.01em;white-space:nowrap;background:var(--dsw-alias-interactive-bg-hover,rgba(0,0,0,.06));color:var(--dsw-alias-label-secondary,#5b6472);}",
      ".dsh-career-pill::before{content:'';width:5px;height:5px;border-radius:50%;background:currentColor;}",
      ".dsh-career-pill[data-tone='info']{background:color-mix(in srgb,var(--dsw-alias-state-business-primary,#2b6cf6) 13%,transparent);color:var(--dsw-alias-state-business-primary,#2b6cf6);}",
      ".dsh-career-pill[data-tone='accent']{background:color-mix(in srgb,#7b5cff 14%,transparent);color:#6a4bf0;}",
      ".dsh-career-pill[data-tone='success']{background:color-mix(in srgb,var(--dsw-alias-state-success-primary,#1a9e63) 14%,transparent);color:var(--dsw-alias-state-success-primary,#1a9e63);}",
      ".dsh-career-pill[data-tone='warn']{background:color-mix(in srgb,var(--dsw-alias-state-warn-primary,#c98a0a) 16%,transparent);color:var(--dsw-alias-state-warn-label,#a06c00);}",
      ".dsh-career-pill[data-tone='danger']{background:color-mix(in srgb,var(--dsw-alias-state-error-primary,#cf3535) 13%,transparent);color:var(--dsw-alias-state-error-primary,#cf3535);}",
      ".dsh-career-pill[data-tone='muted']{opacity:.75;}",
      ".dsh-career-card{border:1px solid var(--dsw-alias-border-l2,rgba(0,0,0,.08));border-radius:12px;background:var(--dsw-alias-bg-base,#fff);padding:14px 16px;margin-top:14px;}",
      ".dsh-career-card-h{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px;}",
      ".dsh-career-card-h h3{margin:0;font-size:12px;font-weight:650;text-transform:uppercase;letter-spacing:.055em;color:var(--dsw-alias-label-tertiary,#7a8190);}",
      ".dsh-career-grid{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(260px,.65fr);gap:14px;align-items:start;}",
      ".dsh-career-fields{display:grid;grid-template-columns:1fr 1fr;gap:10px;}",
      ".dsh-career-field{display:flex;flex-direction:column;gap:5px;min-width:0;}",
      ".dsh-career-field-wide{grid-column:1/-1;}",
      ".dsh-career-label{font-size:11px;font-weight:600;letter-spacing:.02em;color:var(--dsw-alias-label-tertiary,#7a8190);}",
      ".dsh-career-input,.dsh-career-textarea,.dsh-career-select{width:100%;border:1px solid var(--dsw-alias-border-l2,rgba(0,0,0,.12));background:var(--dsw-alias-bg-base,#fff);color:inherit;font:inherit;font-size:13px;border-radius:8px;padding:7px 10px;outline:none;}",
      ".dsh-career-input:focus,.dsh-career-textarea:focus,.dsh-career-select:focus{border-color:var(--career-accent);box-shadow:0 0 0 2px color-mix(in srgb,var(--career-accent) 16%,transparent);}",
      ".dsh-career-textarea{resize:vertical;line-height:1.55;min-height:84px;}",
      ".dsh-career-actions{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:14px;}",
      ".dsh-career-seg{display:inline-flex;border:1px solid var(--dsw-alias-border-l2,rgba(0,0,0,.12));border-radius:8px;overflow:hidden;height:32px;}",
      ".dsh-career-seg button{appearance:none;border:0;background:transparent;color:var(--dsw-alias-label-secondary,#5b6472);font:inherit;font-size:12px;font-weight:600;padding:0 12px;cursor:pointer;}",
      ".dsh-career-seg button[data-active='true']{background:var(--career-accent);color:#fff;}",
      ".dsh-career-flash{margin:12px 0 0;padding:9px 12px;border-radius:9px;font-size:12.5px;line-height:1.45;background:var(--dsw-alias-interactive-bg-hover,rgba(0,0,0,.05));}",
      ".dsh-career-flash[data-kind='error']{background:color-mix(in srgb,var(--dsw-alias-state-error-primary,#cf3535) 10%,transparent);color:var(--dsw-alias-state-error-primary,#cf3535);}",
      ".dsh-career-flash[data-kind='success']{background:color-mix(in srgb,var(--dsw-alias-state-success-primary,#1a9e63) 11%,transparent);color:var(--dsw-alias-state-success-primary,#1a9e63);}",
      ".dsh-career-run{display:flex;flex-direction:column;gap:8px;border:1px solid var(--dsw-alias-border-l1,rgba(0,0,0,.06));border-radius:10px;padding:10px 12px;margin-bottom:8px;background:var(--dsw-alias-bg-layer-1,#fafbfc);}",
      ".dsh-career-run-top{display:flex;align-items:center;gap:8px;justify-content:space-between;}",
      ".dsh-career-run-title{font-size:12.5px;font-weight:600;display:flex;align-items:center;gap:7px;}",
      ".dsh-career-run-time{font-size:11px;color:var(--dsw-alias-label-caption,#8b93a1);}",
      ".dsh-career-run-summary{margin:0;font-size:12px;line-height:1.55;color:var(--dsw-alias-label-secondary,#5b6472);white-space:pre-wrap;max-height:150px;overflow:auto;}",
      ".dsh-career-files{display:flex;flex-wrap:wrap;gap:6px;}",
      ".dsh-career-file{display:inline-flex;align-items:center;gap:5px;font-size:11.5px;text-decoration:none;color:var(--dsw-alias-link,#2b6cf6);border:1px solid var(--dsw-alias-border-l2,rgba(0,0,0,.1));border-radius:999px;padding:3px 9px;}",
      ".dsh-career-file:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(0,0,0,.04));}",
      ".dsh-career-history{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:8px;max-height:200px;overflow:auto;}",
      ".dsh-career-history li{display:flex;gap:8px;font-size:11.5px;color:var(--dsw-alias-label-secondary,#5b6472);line-height:1.4;}",
      ".dsh-career-history time{color:var(--dsw-alias-label-caption,#8b93a1);white-space:nowrap;font-variant-numeric:tabular-nums;flex:none;}",
      ".dsh-career-verdict{display:flex;align-items:center;gap:8px;font-size:13px;font-weight:600;}",
      ".dsh-career-sources{display:flex;flex-direction:column;gap:5px;margin:8px 0 0;padding:0;list-style:none;}",
      ".dsh-career-sources a{font-size:11.5px;color:var(--dsw-alias-link,#2b6cf6);text-decoration:none;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}",
      ".dsh-career-sources a:hover{text-decoration:underline;}",
      ".dsh-career-changes{margin:8px 0 0;padding-left:16px;font-size:12px;line-height:1.55;color:var(--dsw-alias-label-secondary,#5b6472);}",
      ".dsh-career-spinner{width:12px;height:12px;border-radius:50%;border:2px solid color-mix(in srgb,currentColor 25%,transparent);border-top-color:currentColor;animation:dsh-career-spin .8s linear infinite;display:inline-block;}",
      "@keyframes dsh-career-spin{to{transform:rotate(360deg)}}",
      ".dsh-career-muted{font-size:12px;color:var(--dsw-alias-label-tertiary,#7a8190);line-height:1.5;}",
      ".dsh-career-kbd{font-family:ui-monospace,Menlo,monospace;font-size:10.5px;background:var(--dsw-alias-interactive-bg-hover,rgba(0,0,0,.05));border-radius:4px;padding:1px 5px;}",
      "@container (max-width:900px){.dsh-career-body{grid-template-columns:264px minmax(0,1fr);}.dsh-career-grid{grid-template-columns:1fr;}}",
      "@media (max-width:720px){.dsh-career-body{grid-template-columns:1fr;}.dsh-career-list{max-height:38vh;border-right:0;border-bottom:1px solid var(--dsw-alias-border-l2,rgba(0,0,0,.08));}.dsh-career-fields{grid-template-columns:1fr;}.dsh-career-head{padding:14px 16px 12px;}.dsh-career-detail{padding:14px 16px 30px;}}",
    ].join("\n");

    function Icon({ name, size = 16 }) {
      const common = {
        width: size,
        height: size,
        viewBox: "0 0 24 24",
        fill: "none",
        stroke: "currentColor",
        strokeWidth: 1.7,
        strokeLinecap: "round",
        strokeLinejoin: "round",
        "aria-hidden": "true",
      };
      const paths = {
        briefcase: [
          h("rect", { key: "a", x: 3, y: 7, width: 18, height: 13, rx: 2.5 }),
          h("path", { key: "b", d: "M8.5 7V5.6A1.6 1.6 0 0 1 10.1 4h3.8a1.6 1.6 0 0 1 1.6 1.6V7" }),
          h("path", { key: "c", d: "M3 12.5h18" }),
        ],
        plus: [h("path", { key: "a", d: "M12 5v14M5 12h14" })],
        refresh: [
          h("path", { key: "a", d: "M20 11a8 8 0 1 0-.9 4.2" }),
          h("path", { key: "b", d: "M20 4.5V11h-6.2" }),
        ],
        globe: [
          h("circle", { key: "a", cx: 12, cy: 12, r: 8.5 }),
          h("path", { key: "b", d: "M3.5 12h17M12 3.5c2.4 2.4 3.6 5.4 3.6 8.5S14.4 18.1 12 20.5c-2.4-2.4-3.6-5.4-3.6-8.5S9.6 5.9 12 3.5Z" }),
        ],
        spark: [
          h("path", { key: "a", d: "M12 3.5 13.7 9l5.5 1.7-5.5 1.7L12 18l-1.7-5.6L4.8 10.7 10.3 9 12 3.5Z" }),
          h("path", { key: "b", d: "M18.5 16.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2Z" }),
        ],
        folder: [
          h("path", { key: "a", d: "M3.5 7.5A2 2 0 0 1 5.5 5.5h4l2 2.5h6a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-12a2 2 0 0 1-2-2v-10Z" }),
        ],
        file: [
          h("path", { key: "a", d: "M6 3.5h7l4.5 4.5v12.5H6V3.5Z" }),
          h("path", { key: "b", d: "M13 3.5V8h4.5" }),
        ],
        trash: [
          h("path", { key: "a", d: "M4.5 7h15M9.5 7V5.2A1.2 1.2 0 0 1 10.7 4h2.6a1.2 1.2 0 0 1 1.2 1.2V7" }),
          h("path", { key: "b", d: "M6.5 7l.8 12.2A1.8 1.8 0 0 0 9.1 21h5.8a1.8 1.8 0 0 0 1.8-1.8L17.5 7" }),
        ],
        external: [
          h("path", { key: "a", d: "M14 4h6v6M20 4l-8.5 8.5" }),
          h("path", { key: "b", d: "M18.5 14.5v4A1.5 1.5 0 0 1 17 20H5.5A1.5 1.5 0 0 1 4 18.5V7a1.5 1.5 0 0 1 1.5-1.5h4" }),
        ],
        check: [h("path", { key: "a", d: "M4.5 12.5l5 5 10-11" })],
        clock: [
          h("circle", { key: "a", cx: 12, cy: 12, r: 8.5 }),
          h("path", { key: "b", d: "M12 7.5V12l3 2" }),
        ],
        alert: [
          h("path", { key: "a", d: "M12 3.8 21 20H3L12 3.8Z" }),
          h("path", { key: "b", d: "M12 9.5v4.2M12 17.2v.2" }),
        ],
        search: [
          h("circle", { key: "a", cx: 11, cy: 11, r: 6.5 }),
          h("path", { key: "b", d: "M16 16l4 4" }),
        ],
      };
      return h("svg", common, paths[name] || paths.briefcase);
    }

    function formatDate(iso) {
      if (!iso) return "";
      const date = new Date(iso);
      if (Number.isNaN(date.getTime())) return "";
      return date.toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" });
    }

    function formatDateTime(iso) {
      if (!iso) return "";
      const date = new Date(iso);
      if (Number.isNaN(date.getTime())) return "";
      return date.toLocaleString("fr-FR", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
    }

    function timeAgo(iso) {
      if (!iso) return "";
      const diff = Date.now() - new Date(iso).getTime();
      if (!Number.isFinite(diff)) return "";
      const minutes = Math.round(diff / 60000);
      if (minutes < 1) return "à l’instant";
      if (minutes < 60) return `il y a ${minutes} min`;
      const hours = Math.round(minutes / 60);
      if (hours < 24) return `il y a ${hours} h`;
      const days = Math.round(hours / 24);
      if (days < 30) return `il y a ${days} j`;
      return formatDate(iso);
    }

    function isFollowUpDue(offer) {
      if (!offer || !offer.nextFollowUp) return false;
      if (["offre", "refuse", "clos"].includes(offer.status)) return false;
      const due = new Date(`${offer.nextFollowUp}T23:59:59`);
      return Number.isFinite(due.getTime()) && due.getTime() < Date.now();
    }

    const BLANK = {
      id: null,
      title: "",
      company: "",
      url: "",
      language: "fr",
      baseCv: "",
      text: "",
      status: "a_postuler",
      notes: "",
      nextFollowUp: "",
      appliedAt: "",
    };

    async function apiFetch(path, options = {}) {
      const response = await fetch(API + path, {
        ...options,
        headers: { "content-type": "application/json", ...(options.headers || {}) },
      });
      const text = await response.text();
      let body = null;
      try {
        body = text ? JSON.parse(text) : null;
      } catch {
        body = null;
      }
      if (!response.ok) {
        const message = body && body.error && body.error.message ? body.error.message : `HTTP ${response.status}`;
        const error = new Error(message);
        error.code = body && body.error ? body.error.code : undefined;
        throw error;
      }
      return body;
    }

    function StatusPill({ status, statuses }) {
      const found = (statuses || STATUS_FALLBACK).find((item) => item.id === status) || STATUS_FALLBACK[0];
      return h("span", { className: "dsh-career-pill", "data-tone": found.tone || "neutral" }, found.label);
    }

    function Field({ label, wide, children }) {
      return h("label", { className: "dsh-career-field" + (wide ? " dsh-career-field-wide" : "") },
        h("span", { className: "dsh-career-label" }, label),
        children,
      );
    }

    function RunCard({ run, statuses, onOpenFolder }) {
      const running = run.status === "running";
      const kindLabel = run.kind === "generate" ? "CV + lettre" : "Veille de l’offre";
      const tone = run.status === "succeeded" ? "success" : run.status === "running" ? "info" : run.status === "cancelled" ? "muted" : "danger";
      return h("div", { className: "dsh-career-run" },
        h("div", { className: "dsh-career-run-top" },
          h("div", { className: "dsh-career-run-title" },
            running ? h("span", { className: "dsh-career-spinner" }) : h(Icon, { name: run.status === "succeeded" ? "check" : "alert", size: 13 }),
            kindLabel,
          ),
          h("span", { className: "dsh-career-pill", "data-tone": tone },
            running ? "En cours" : run.status === "succeeded" ? "Terminé" : run.status === "cancelled" ? "Annulé" : run.status === "interrupted" ? "Interrompu" : "Échec",
          ),
        ),
        h("div", { className: "dsh-career-run-time" }, formatDateTime(run.startedAt), running ? " · ça peut prendre 2 à 5 min" : run.endedAt ? ` · ${timeAgo(run.endedAt)}` : ""),
        run.summary ? h("p", { className: "dsh-career-run-summary" }, run.summary) : null,
        run.error ? h("p", { className: "dsh-career-run-summary", style: { color: "var(--dsw-alias-state-error-primary,#cf3535)" } }, run.error) : null,
        run.compileError ? h("p", { className: "dsh-career-run-summary", style: { color: "var(--dsw-alias-state-warn-label,#a06c00)" } }, run.compileError) : null,
        run.files && run.files.length > 0
          ? h("div", { className: "dsh-career-files" },
              run.files.map((file) => {
                const href = API + "/file?path=" + encodeURIComponent(file.path);
                const isPdf = /\.pdf$/i.test(file.name);
                return h("a", {
                  key: file.path,
                  className: "dsh-career-file",
                  href,
                  target: "_blank",
                  rel: "noreferrer",
                  title: isPdf ? "Ouvrir le PDF" : "Ouvrir le fichier",
                }, h(Icon, { name: "file", size: 12 }), file.name);
              }),
            )
          : null,
        run.folder && onOpenFolder
          ? h("div", null, h("button", { type: "button", className: "dsh-career-btn dsh-career-btn-sm dsh-career-btn-ghost", onClick: onOpenFolder }, h(Icon, { name: "folder", size: 12 }), "Ouvrir le dossier"))
          : null,
      );
    }

    function UpdateCard({ offer }) {
      const update = offer.lastUpdate;
      if (!update) return null;
      const verdictMap = {
        open: { label: "Offre toujours ouverte", tone: "success", icon: "check" },
        closed: { label: "Offre fermée ou retirée", tone: "danger", icon: "alert" },
        unknown: { label: "État indéterminé", tone: "warn", icon: "alert" },
      };
      const verdict = verdictMap[update.verdict] || verdictMap.unknown;
      return h("div", { className: "dsh-career-card" },
        h("div", { className: "dsh-career-card-h" },
          h("h3", null, "Veille de l’offre"),
          h("span", { className: "dsh-career-run-time" }, timeAgo(update.at)),
        ),
        h("div", { className: "dsh-career-verdict" },
          h(Icon, { name: verdict.icon, size: 15 }),
          h("span", { className: "dsh-career-pill", "data-tone": verdict.tone }, verdict.label),
          update.deadline ? h("span", { className: "dsh-career-run-time" }, "Deadline : " + formatDate(update.deadline)) : null,
        ),
        update.summary ? h("p", { className: "dsh-career-run-summary", style: { marginTop: "8px" } }, update.summary) : null,
        update.changes && update.changes.length > 0
          ? h("ul", { className: "dsh-career-changes" }, update.changes.map((change, index) => h("li", { key: index }, change)))
          : null,
        update.sources && update.sources.length > 0
          ? h("ul", { className: "dsh-career-sources" },
              update.sources.map((source, index) => h("li", { key: index },
                h("a", { href: source.url, target: "_blank", rel: "noreferrer" }, source.title || source.url),
              )),
            )
          : null,
      );
    }

    function CareerPage() {
      const [snapshot, setSnapshot] = useState(null);
      const [loadError, setLoadError] = useState(null);
      const [selectedId, setSelectedId] = useState(null);
      const [draft, setDraft] = useState(null);
      const [busy, setBusy] = useState(null);
      const [flash, setFlash] = useState(null);
      const [search, setSearch] = useState("");
      const [files, setFiles] = useState([]);
      const initialized = useRef(false);
      const draftRef = useRef(null);
      draftRef.current = draft;

      const load = useCallback(async () => {
        try {
          const next = await apiFetch("/state");
          setSnapshot(next);
          setLoadError(null);
          setDraft((current) => {
            if (!current || !current.id) return current;
            const fresh = next.offers.find((offer) => offer.id === current.id);
            if (!fresh) return current;
            return {
              ...current,
              lastUpdate: fresh.lastUpdate,
              lastRun: fresh.lastRun,
              history: fresh.history,
              folder: fresh.folder,
            };
          });
          if (!initialized.current && next.offers.length > 0) {
            initialized.current = true;
            setSelectedId(next.offers[0].id);
            setDraft({ ...next.offers[0] });
          }
          return next;
        } catch (error) {
          setLoadError(error instanceof Error ? error.message : String(error));
          return null;
        }
      }, []);

      useEffect(() => {
        void load();
        const timer = window.setInterval(() => { void load(); }, POLL_MS);
        return () => window.clearInterval(timer);
      }, [load]);

      const selectedOffer = snapshot && selectedId
        ? snapshot.offers.find((offer) => offer.id === selectedId)
        : null;

      useEffect(() => {
        if (!selectedId) return;
        if (!snapshot) return;
        const fresh = snapshot.offers.find((offer) => offer.id === selectedId);
        if (!fresh) return;
        const current = draftRef.current;
        if (!current || current.id !== selectedId) setDraft({ ...fresh });
      }, [selectedId, snapshot]);

      useEffect(() => {
        if (!selectedId) { setFiles([]); return undefined; }
        let cancelled = false;
        apiFetch("/offers/" + encodeURIComponent(selectedId) + "/files")
          .then((result) => { if (!cancelled) setFiles((result.files || []).filter((file) => /\.(tex|pdf|md|json)$/i.test(file.name))); })
          .catch(() => { if (!cancelled) setFiles([]); });
        return () => { cancelled = true; };
      }, [selectedId, snapshot ? snapshot.offers.find((offer) => offer.id === selectedId)?.lastRun?.at : null]);

      const openOffer = (offer) => {
        setSelectedId(offer.id);
        setDraft({ ...offer });
        setFlash(null);
      };

      const newOffer = () => {
        initialized.current = true;
        setSelectedId(null);
        setDraft({ ...BLANK });
        setFiles([]);
        setFlash(null);
      };

      const updateDraft = (patch) => setDraft((current) => ({ ...(current || BLANK), ...patch }));

      const save = async (extra = {}) => {
        const current = { ...(draft || BLANK), ...extra };
        if (!current.title.trim() && !current.company.trim()) {
          setFlash({ kind: "error", message: "Renseigne au moins le poste ou l’entreprise." });
          return null;
        }
        setBusy("save");
        try {
          const result = await apiFetch("/offers", { method: "POST", body: JSON.stringify({ offer: current }) });
          const saved = result.offer;
          setDraft({ ...saved });
          setSelectedId(saved.id);
          setFlash({ kind: "success", message: "Candidature enregistrée." });
          await load();
          return saved;
        } catch (error) {
          setFlash({ kind: "error", message: error instanceof Error ? error.message : String(error) });
          return null;
        } finally {
          setBusy(null);
        }
      };

      const generate = async () => {
        const saved = draft && draft.id ? await save() : await save();
        if (!saved) return;
        setBusy("generate");
        setFlash(null);
        try {
          await apiFetch("/offers/" + encodeURIComponent(saved.id) + "/generate", {
            method: "POST",
            body: JSON.stringify({ language: saved.language, baseCv: saved.baseCv }),
          });
          setFlash({ kind: "success", message: "Génération lancée. DeepSeek lit tes CV et rédige le CV + la lettre ; tu peux continuer à travailler, le résultat apparaît ici." });
          await load();
        } catch (error) {
          setFlash({ kind: "error", message: error instanceof Error ? error.message : String(error) });
        } finally {
          setBusy(null);
        }
      };

      const refreshOffer = async () => {
        if (!draft || !draft.id) {
          const saved = await save();
          if (!saved) return;
          return refreshOn(saved.id);
        }
        return refreshOn(draft.id);
      };

      const refreshOn = async (id) => {
        setBusy("refresh");
        setFlash(null);
        try {
          await apiFetch("/offers/" + encodeURIComponent(id) + "/refresh", { method: "POST", body: "{}" });
          setFlash({ kind: "success", message: "Recherche web lancée : DeepSeek vérifie si l’offre est toujours ouverte et note les changements." });
          await load();
        } catch (error) {
          setFlash({ kind: "error", message: error instanceof Error ? error.message : String(error) });
        } finally {
          setBusy(null);
        }
      };

      const changeStatus = async (status) => {
        if (!draft || !draft.id) {
          updateDraft({ status });
          return;
        }
        updateDraft({ status });
        try {
          await apiFetch("/offers/" + encodeURIComponent(draft.id) + "/status", {
            method: "POST",
            body: JSON.stringify({ status, notes: draft.notes, nextFollowUp: draft.nextFollowUp }),
          });
          await load();
        } catch (error) {
          setFlash({ kind: "error", message: error instanceof Error ? error.message : String(error) });
        }
      };

      const recompile = async () => {
        if (!draft || !draft.id) return;
        setBusy("compile");
        setFlash(null);
        try {
          const result = await apiFetch("/offers/" + encodeURIComponent(draft.id) + "/compile", { method: "POST", body: "{}" });
          if (result.errors && result.errors.length > 0) {
            setFlash({ kind: "error", message: "Compilation terminée avec des erreurs : " + result.errors.map((item) => item.name).join(", ") });
          } else {
            setFlash({ kind: "success", message: "PDF recompilés dans le dossier de la candidature." });
          }
          if (Array.isArray(result.files)) setFiles(result.files);
          await load();
        } catch (error) {
          setFlash({ kind: "error", message: error instanceof Error ? error.message : String(error) });
        } finally {
          setBusy(null);
        }
      };

      const removeOffer = async () => {
        if (!draft || !draft.id) { newOffer(); return; }
        if (!window.confirm("Supprimer cette candidature ? Les fichiers générés restent sur le disque.")) return;
        setBusy("delete");
        try {
          await apiFetch("/offers/" + encodeURIComponent(draft.id), { method: "DELETE" });
          setSelectedId(null);
          setDraft(null);
          setFlash({ kind: "success", message: "Candidature supprimée." });
          await load();
        } catch (error) {
          setFlash({ kind: "error", message: error instanceof Error ? error.message : String(error) });
        } finally {
          setBusy(null);
        }
      };

      const reveal = async () => {
        if (!draft || !draft.id) return;
        try {
          await apiFetch("/offers/" + encodeURIComponent(draft.id) + "/reveal", { method: "POST", body: "{}" });
        } catch (error) {
          setFlash({ kind: "error", message: error instanceof Error ? error.message : String(error) });
        }
      };

      const statuses = (snapshot && snapshot.statuses) || STATUS_FALLBACK;
      const cvs = snapshot ? snapshot.cvs : { fr: [], en: [] };
      const language = draft ? draft.language : "fr";
      const cvOptions = language === "en" ? cvs.en : cvs.fr;
      const runs = snapshot && draft && draft.id
        ? snapshot.runs.filter((run) => run.offerId === draft.id)
        : [];
      const running = runs.find((run) => run.status === "running");
      const offers = snapshot ? snapshot.offers : [];
      const filtered = search.trim()
        ? offers.filter((offer) => (offer.company + " " + offer.title).toLowerCase().includes(search.trim().toLowerCase()))
        : offers;
      const dueCount = offers.filter(isFollowUpDue).length;

      const head = h("header", { className: "dsh-career-head" },
        h("div", null,
          h("h2", { className: "dsh-career-title" }, h(Icon, { name: "briefcase", size: 18 }), "Candidatures"),
          h("p", { className: "dsh-career-sub" },
            offers.length === 0 ? "Suis tes offres, génère un CV et une lettre sur mesure, garde l’état de chaque candidature."
              : offers.length + " offre" + (offers.length > 1 ? "s" : "") + (dueCount > 0 ? " · " + dueCount + " relance" + (dueCount > 1 ? "s" : "") + " à faire" : "") + (snapshot && snapshot.latex.available ? " · PDF activé" : ""),
          ),
        ),
        h("div", { style: { display: "flex", gap: "8px" } },
          h("button", { type: "button", className: "dsh-career-btn dsh-career-btn-primary", onClick: newOffer }, h(Icon, { name: "plus", size: 14 }), "Nouvelle candidature"),
        ),
      );

      const list = h("aside", { className: "dsh-career-list" },
        h("div", { className: "dsh-career-list-top" },
          h("div", { style: { position: "relative", flex: 1, display: "flex", alignItems: "center" } },
            h("span", { style: { position: "absolute", left: "9px", display: "flex", color: "var(--dsw-alias-label-caption,#8b93a1)" } }, h(Icon, { name: "search", size: 14 })),
            h("input", {
              className: "dsh-career-search",
              style: { paddingLeft: "29px" },
              placeholder: "Rechercher…",
              value: search,
              onChange: (event) => setSearch(event.target.value),
            }),
          ),
        ),
        h("div", { className: "dsh-career-items" },
          filtered.length === 0
            ? h("p", { className: "dsh-career-muted", style: { padding: "14px 10px" } }, offers.length === 0 ? "Aucune candidature pour l’instant. Crée la première avec « Nouvelle candidature »." : "Aucun résultat.")
            : filtered.map((offer) => h("button", {
                key: offer.id,
                type: "button",
                className: "dsh-career-item",
                "data-active": offer.id === selectedId ? "true" : "false",
                onClick: () => openOffer(offer),
              },
                h("div", { className: "dsh-career-item-top" },
                  h("span", { className: "dsh-career-item-company" }, offer.company || "Entreprise"),
                  h(StatusPill, { status: offer.status, statuses }),
                ),
                h("span", { className: "dsh-career-item-title" }, offer.title || "Poste"),
                h("span", { className: "dsh-career-item-meta" },
                  h(Icon, { name: offer.language === "en" ? "globe" : "file", size: 11 }),
                  offer.language === "en" ? "EN" : "FR",
                  h("span", null, "·"),
                  h("span", null, offer.updatedAt ? timeAgo(offer.updatedAt) : ""),
                  isFollowUpDue(offer) ? h("span", { className: "dsh-career-pill", "data-tone": "warn", style: { marginLeft: "auto", height: "17px", fontSize: "10px" } }, "Relance") : null,
                ),
              )),
        ),
      );

      let detail;
      if (!draft) {
        detail = h("section", { className: "dsh-career-detail" },
          h("div", { className: "dsh-career-empty" },
            h(Icon, { name: "spark", size: 30 }),
            h("h3", null, "Une candidature, un CV sur mesure"),
            h("p", null, "Colle l’offre, choisis la langue (FR / EN) et le CV de base, puis lance la génération. DeepSeek rédige le CV et la lettre à partir de tes CV existants, et vérifie ensuite si l’offre est toujours ouverte."),
            h("button", { type: "button", className: "dsh-career-btn dsh-career-btn-primary", onClick: newOffer }, h(Icon, { name: "plus", size: 14 }), "Créer une candidature"),
          ),
        );
      } else {
        detail = h("section", { className: "dsh-career-detail" },
          flash ? h("p", { className: "dsh-career-flash", "data-kind": flash.kind, role: "status" }, flash.message) : null,
          h("div", { className: "dsh-career-grid" },
            h("div", null,
              h("div", { className: "dsh-career-fields" },
                h(Field, { label: "Entreprise" },
                  h("input", { className: "dsh-career-input", placeholder: "Ex. Dococlic", value: draft.company || "", onChange: (event) => updateDraft({ company: event.target.value }) }),
                ),
                h(Field, { label: "Poste" },
                  h("input", { className: "dsh-career-input", placeholder: "Ex. Développeur Full Stack Java", value: draft.title || "", onChange: (event) => updateDraft({ title: event.target.value }) }),
                ),
                h(Field, { label: "Lien de l’offre", wide: true },
                  h("input", { className: "dsh-career-input", placeholder: "https://…", value: draft.url || "", onChange: (event) => updateDraft({ url: event.target.value }) }),
                ),
                h(Field, { label: "Langue du CV & de la lettre" },
                  h("div", { className: "dsh-career-seg" },
                    ["fr", "en"].map((code) => h("button", {
                      key: code,
                      type: "button",
                      "data-active": draft.language === code ? "true" : "false",
                      onClick: () => updateDraft({ language: code, baseCv: "" }),
                    }, code === "fr" ? "Français" : "English")),
                  ),
                ),
                h(Field, { label: "CV de base" },
                  h("select", {
                    className: "dsh-career-select",
                    value: draft.baseCv || "",
                    onChange: (event) => updateDraft({ baseCv: event.target.value }),
                  },
                    h("option", { value: "" }, "Choisir automatiquement"),
                    cvOptions.map((name) => h("option", { key: name, value: name }, name.replace(/\.tex$/, ""))),
                  ),
                ),
                h(Field, { label: "Statut", wide: true },
                  h("select", {
                    className: "dsh-career-select",
                    value: draft.status || "a_postuler",
                    onChange: (event) => { void changeStatus(event.target.value); },
                  },
                    statuses.map((status) => h("option", { key: status.id, value: status.id }, status.label)),
                  ),
                ),
                h(Field, { label: "Texte de l’offre / missions", wide: true },
                  h("textarea", {
                    className: "dsh-career-textarea",
                    rows: 7,
                    placeholder: "Colle ici l’annonce complète : missions, stack, profil recherché, lieu, contrat…",
                    value: draft.text || "",
                    onChange: (event) => updateDraft({ text: event.target.value }),
                  }),
                ),
                h(Field, { label: "Notes personnelles", wide: true },
                  h("textarea", {
                    className: "dsh-career-textarea",
                    rows: 3,
                    placeholder: "Contact, retour, questions pour l’entretien…",
                    value: draft.notes || "",
                    onChange: (event) => updateDraft({ notes: event.target.value }),
                  }),
                ),
                h(Field, { label: "Prochaine relance" },
                  h("input", {
                    className: "dsh-career-input",
                    type: "date",
                    value: draft.nextFollowUp || "",
                    onChange: (event) => updateDraft({ nextFollowUp: event.target.value }),
                  }),
                ),
              ),
              h("div", { className: "dsh-career-actions" },
                h("button", { type: "button", className: "dsh-career-btn dsh-career-btn-primary", disabled: Boolean(busy) || Boolean(running), onClick: generate },
                  Boolean(running) ? h("span", { className: "dsh-career-spinner" }) : h(Icon, { name: "spark", size: 14 }),
                  Boolean(running) ? "Génération en cours…" : "Générer CV + lettre",
                ),
                h("button", { type: "button", className: "dsh-career-btn", disabled: Boolean(busy), onClick: refreshOffer },
                  h(Icon, { name: "globe", size: 14 }),
                  "Actualiser l’offre",
                ),
                draft.id ? h("button", { type: "button", className: "dsh-career-btn", disabled: Boolean(busy) || !snapshot || !snapshot.latex.available, onClick: recompile, title: snapshot && snapshot.latex.available ? "Recompiler les .tex en PDF" : "Aucun compilateur LaTeX détecté" },
                  h(Icon, { name: "refresh", size: 14 }),
                  busy === "compile" ? "Compilation…" : "Recompiler PDF",
                ) : null,
                h("button", { type: "button", className: "dsh-career-btn", disabled: busy === "save", onClick: () => save() },
                  h(Icon, { name: "check", size: 14 }),
                  busy === "save" ? "Enregistrement…" : "Enregistrer",
                ),
                draft.id ? h("button", { type: "button", className: "dsh-career-btn dsh-career-btn-ghost", onClick: reveal }, h(Icon, { name: "folder", size: 14 }), "Dossier") : null,
                draft.id ? h("button", { type: "button", className: "dsh-career-btn dsh-career-btn-ghost dsh-career-btn-danger", onClick: removeOffer, disabled: busy === "delete" }, h(Icon, { name: "trash", size: 14 }), "Supprimer") : null,
              ),
              h("p", { className: "dsh-career-muted", style: { marginTop: "8px" } },
                "La génération utilise les CV de ", h("span", { className: "dsh-career-kbd" }, language === "en" ? "CV_EN" : "CV_FR"),
                " comme source. Rien n’est inventé : DeepSeek reformule uniquement ce qui existe dans tes CV.",
              ),
              h(UpdateCard, { offer: draft }),
              h("div", { className: "dsh-career-card" },
                h("div", { className: "dsh-career-card-h" },
                  h("h3", null, "Générations & fichiers"),
                  h("span", { className: "dsh-career-run-time" }, files.length > 0 ? files.length + " fichier" + (files.length > 1 ? "s" : "") : ""),
                ),
                runs.length === 0
                  ? h("p", { className: "dsh-career-muted" }, "Aucune génération pour cette offre. Lance « Générer CV + lettre ».")
                  : runs.slice(0, 4).map((run) => h(RunCard, { key: run.id, run, statuses, onOpenFolder: reveal })),
                files.length > 0 && runs.length === 0
                  ? h("div", { className: "dsh-career-files" }, files.map((file) => h("a", { key: file.path, className: "dsh-career-file", href: API + "/file?path=" + encodeURIComponent(file.path), target: "_blank", rel: "noreferrer" }, h(Icon, { name: "file", size: 12 }), file.name)))
                  : null,
              ),
            ),
            h("div", null,
              h("div", { className: "dsh-career-card", style: { marginTop: 0 } },
                h("div", { className: "dsh-career-card-h" }, h("h3", null, "Suivi")),
                h("div", { style: { display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" } },
                  h(StatusPill, { status: draft.status, statuses }),
                  isFollowUpDue(draft) ? h("span", { className: "dsh-career-pill", "data-tone": "warn" }, "Relance due") : null,
                  draft.appliedAt ? h("span", { className: "dsh-career-run-time" }, "Postulé le " + formatDate(draft.appliedAt)) : null,
                ),
                draft.nextFollowUp ? h("p", { className: "dsh-career-muted", style: { marginTop: "8px" } }, h(Icon, { name: "clock", size: 12 }), " Prochaine relance : " + formatDate(draft.nextFollowUp)) : null,
                draft.history && draft.history.length > 0
                  ? h("ul", { className: "dsh-career-history", style: { marginTop: "12px" } },
                      draft.history.slice().reverse().slice(0, 10).map((entry, index) => h("li", { key: index },
                        h("time", null, formatDateTime(entry.at)),
                        h("span", null, entry.detail || entry.type),
                      )),
                    )
                  : h("p", { className: "dsh-career-muted", style: { marginTop: "10px" } }, "L’historique des changements de statut apparaîtra ici."),
              ),
              h("div", { className: "dsh-career-card" },
                h("div", { className: "dsh-career-card-h" }, h("h3", null, "Aide")),
                h("p", { className: "dsh-career-muted" },
                  "1. Colle l’offre et choisis FR ou EN.", h("br"),
                  "2. « Générer CV + lettre » écrit les .tex", snapshot && snapshot.latex.available ? " et les PDF" : "", " dans Applications/.", h("br"),
                  "3. « Actualiser l’offre » relance une recherche web pour vérifier que l’offre est toujours en ligne et signaler les changements.", h("br"),
                  "4. Fais avancer le statut au fil des relances et entretiens.",
                ),
                !snapshot || !snapshot.latex.available
                  ? h("p", { className: "dsh-career-muted", style: { marginTop: "8px", color: "var(--dsw-alias-state-warn-label,#a06c00)" } }, "Aucun compilateur LaTeX détecté : les .tex seront générés, mais pas les PDF.")
                  : null,
              ),
            ),
          ),
        );
      }

      return h("div", { className: "dsh-career" },
        head,
        loadError && !snapshot ? h("div", { style: { padding: "20px" } }, h("p", { className: "dsh-career-flash", "data-kind": "error" }, "Impossible de charger les candidatures : " + loadError)) : null,
        h("div", { className: "dsh-career-body" }, list, detail),
      );
    }

    function CareerIcon({ size }) {
      return h(Icon, { name: "briefcase", size: size || 16 });
    }

    function apply(ctx) {
      ctx.effect(() => {
        const tag = document.createElement("style");
        tag.setAttribute("data-plugin", "@ali/dsh-career-studio");
        tag.textContent = STYLE_CSS;
        document.head.appendChild(tag);
        return () => { tag.remove(); };
      }, "@ali/dsh-career-studio: styles");

      ctx.slots.inject("main", () => ctx.slots.register({
        name: "main",
        key: PANEL_ID,
      }, CareerPage));

      ctx.slots.inject("sidebar.panellist", () => ctx.slots.register({
        name: "sidebar.panellist",
        id: PANEL_ID,
        order: 12,
        label: "Candidatures",
      }, CareerIcon));
    }

    exports.__testing = { CareerPage, RunCard, UpdateCard, StatusPill, Field };
    exports.inject = inject;
    exports.apply = apply;
    return module.exports;
  },
});
