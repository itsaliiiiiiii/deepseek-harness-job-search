window.__ModuleLoader__.load({
  id: "@ali/dsh-job-radar",
  factory: (require) => {
    const module = { exports: {} };
    const exports = module.exports;
    Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });

    const React = require("react");
    const h = React.createElement;
    const { useCallback, useEffect, useMemo, useRef, useState } = React;

    const API = "/api/job-radar";
    const CAREER_API = "/api/career-studio";
    const PANEL_ID = "job-radar";
    const POLL_MS = 4000;

    const SITE_PRESETS = [
      { label: "Rekrute", url: "https://www.rekrute.com" },
      { label: "Emploi.ma", url: "https://www.emploi.ma" },
      { label: "LinkedIn Jobs", url: "https://www.linkedin.com/jobs" },
      { label: "Indeed", url: "https://ma.indeed.com" },
      { label: "Dreamjob", url: "https://www.dreamjob.ma" },
      { label: "MarocAnnonces", url: "https://www.marocannonces.com" },
    ];

    const PERIODS = [
      { value: 0, label: "Toutes dates" },
      { value: 1, label: "Dernier jour" },
      { value: 7, label: "7 derniers jours" },
      { value: 30, label: "30 derniers jours" },
    ];
    const PERIOD_STORAGE = "job-radar-periods";

    function readPeriodMap() {
      try {
        if (typeof window === "undefined" || !window.localStorage) return {};
        const raw = window.localStorage.getItem(PERIOD_STORAGE);
        const parsed = raw ? JSON.parse(raw) : {};
        return parsed && typeof parsed === "object" ? parsed : {};
      } catch {
        return {};
      }
    }

    function writePeriodMap(value) {
      try {
        if (typeof window !== "undefined" && window.localStorage) {
          window.localStorage.setItem(PERIOD_STORAGE, JSON.stringify(value));
        }
      } catch {
        // storage is optional
      }
    }

    function periodLabel(days) {
      const found = PERIODS.find((item) => item.value === (Number(days) || 0));
      return found ? found.label : "Toutes dates";
    }

    function isOfferInPeriod(offer, sinceDays) {
      if (!sinceDays) return true;
      if (!offer || !offer.postedAt) return true;
      const raw = String(offer.postedAt);
      const stamp = /^\d{4}-\d{2}-\d{2}/.test(raw)
        ? Date.parse(raw.slice(0, 10) + "T00:00:00Z")
        : Date.parse(raw);
      if (!Number.isFinite(stamp)) return true;
      const cutoff = Date.parse(new Date(Date.now() - sinceDays * 86400000).toISOString().slice(0, 10) + "T00:00:00Z");
      return !Number.isFinite(cutoff) || stamp >= cutoff;
    }

    const CSS = [
      ".dsh-radar{--radar-accent:var(--dsw-alias-state-business-primary,#2b6cf6);height:100%;min-height:0;overflow:auto;background:var(--dsw-alias-bg-base,#fff);color:var(--dsw-alias-label-primary,#16181d);font-family:inherit;}",
      ".dsh-radar *{box-sizing:border-box;}",
      ".dsh-radar-wrap{max-width:1080px;margin:0 auto;padding:calc(24px + var(--dsh-frame-top-clearance,0px)) calc(24px + var(--dsh-frame-trailing-clearance,0px)) 56px calc(24px + var(--dsh-frame-leading-clearance,0px));}",
      ".dsh-radar-head{display:flex;align-items:flex-end;justify-content:space-between;gap:16px;margin-bottom:18px;}",
      ".dsh-radar-title{margin:0;font-size:20px;font-weight:650;letter-spacing:-.01em;display:flex;align-items:center;gap:9px;}",
      ".dsh-radar-sub{margin:5px 0 0;font-size:12.5px;line-height:1.5;color:var(--dsw-alias-label-tertiary,#7a8190);}",
      ".dsh-radar-card{border:1px solid var(--dsw-alias-border-l2,rgba(0,0,0,.09));border-radius:14px;background:var(--dsw-alias-bg-base,#fff);padding:16px 18px;}",
      ".dsh-radar-form{display:flex;flex-direction:column;gap:12px;border:1px solid var(--dsw-alias-border-l2,rgba(0,0,0,.09));border-radius:14px;padding:16px 18px;background:linear-gradient(180deg,color-mix(in srgb,var(--dsw-alias-brand-primary,#3b6cf6) 5%,transparent),transparent 70%);}",
      ".dsh-radar-row{display:flex;gap:8px;align-items:center;}",
      ".dsh-radar-site{position:relative;flex:1;min-width:0;display:flex;align-items:center;}",
      ".dsh-radar-site-ico{position:absolute;left:11px;display:flex;color:var(--dsw-alias-label-caption,#8b93a1);pointer-events:none;}",
      ".dsh-radar-input,.dsh-radar-select{width:100%;height:38px;border:1px solid var(--dsw-alias-border-l2,rgba(0,0,0,.13));border-radius:9px;background:var(--dsw-alias-bg-base,#fff);color:inherit;font:inherit;font-size:13px;padding:0 11px;outline:none;transition:border-color .12s,box-shadow .12s;}",
      ".dsh-radar-input:focus,.dsh-radar-select:focus{border-color:var(--dsw-alias-state-business-primary,#2b6cf6);box-shadow:0 0 0 3px color-mix(in srgb,var(--dsw-alias-state-business-primary,#2b6cf6) 18%,transparent);}",
      ".dsh-radar-input-url{padding-left:34px;font-weight:550;}",
      ".dsh-radar-input::placeholder{color:var(--dsw-alias-label-caption,#8b93a1);font-weight:400;}",
      ".dsh-radar-btn{appearance:none;border:1px solid var(--dsw-alias-border-l2,rgba(0,0,0,.13));background:var(--dsw-alias-bg-base,#fff);color:inherit;font:inherit;font-size:12.5px;font-weight:550;height:34px;padding:0 13px;border-radius:9px;display:inline-flex;align-items:center;justify-content:center;gap:6px;cursor:pointer;white-space:nowrap;transition:background .12s,filter .12s;}",
      ".dsh-radar-btn:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(0,0,0,.045));}",
      ".dsh-radar-btn:disabled{opacity:.5;cursor:default;}",
      ".dsh-radar-btn-primary{height:38px;padding:0 16px;background:var(--dsw-alias-button-primary-fill);border-color:transparent;color:var(--dsw-alias-label-primary-foreground);font-size:13px;font-weight:600;}",
      ".dsh-radar-btn-primary:hover{background:var(--dsw-alias-button-primary-hover);}",
      ".dsh-radar-btn-ghost{border-color:transparent;background:transparent;color:var(--dsw-alias-label-secondary,#5b6472);}",
      ".dsh-radar-btn-sm{height:28px;font-size:11.5px;padding:0 9px;border-radius:8px;}",
      ".dsh-radar-chips{display:flex;flex-wrap:wrap;gap:6px;align-items:center;}",
      ".dsh-radar-chip{appearance:none;border:1px solid var(--dsw-alias-border-l2,rgba(0,0,0,.1));background:var(--dsw-alias-bg-base,#fff);color:var(--dsw-alias-label-secondary,#5b6472);font:inherit;font-size:11.5px;padding:4px 9px;border-radius:999px;cursor:pointer;}",
      ".dsh-radar-chip:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(0,0,0,.04));color:inherit;}",
      ".dsh-radar-chip[data-active='true']{border-color:var(--radar-accent);color:var(--radar-accent);}",
      ".dsh-radar-fields{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr) 162px 132px;gap:9px;}",
      ".dsh-radar-field{display:flex;flex-direction:column;gap:5px;min-width:0;}",
      ".dsh-radar-label{font-size:11px;font-weight:600;letter-spacing:.03em;text-transform:uppercase;color:var(--dsw-alias-label-tertiary,#7a8190);}",
      ".dsh-radar-hint{margin:0;font-size:11.5px;line-height:1.55;color:var(--dsw-alias-label-tertiary,#7a8190);}",
      ".dsh-radar-flash{margin:12px 0 0;padding:10px 13px;border-radius:10px;font-size:12.5px;line-height:1.5;background:var(--dsw-alias-interactive-bg-hover,rgba(0,0,0,.05));}",
      ".dsh-radar-flash[data-kind='error']{background:color-mix(in srgb,var(--dsw-alias-state-error-primary,#cf3535) 10%,transparent);color:var(--dsw-alias-state-error-primary,#cf3535);}",
      ".dsh-radar-flash[data-kind='success']{background:color-mix(in srgb,var(--dsw-alias-state-success-primary,#1a9e63) 11%,transparent);color:var(--dsw-alias-state-success-primary,#1a9e63);}",
      ".dsh-radar-run{display:flex;flex-direction:column;gap:10px;border:1px solid var(--dsw-alias-border-l2,rgba(0,0,0,.09));border-radius:14px;padding:16px 18px;margin-top:16px;background:var(--dsw-alias-bg-layer-1,#fafbfc);}",
      ".dsh-radar-run-top{display:flex;align-items:center;gap:10px;justify-content:space-between;flex-wrap:wrap;}",
      ".dsh-radar-run-title{display:flex;align-items:center;gap:9px;font-size:13.5px;font-weight:600;}",
      ".dsh-radar-run-stage{margin:0;font-size:12.5px;color:var(--dsw-alias-label-secondary,#5b6472);}",
      ".dsh-radar-spinner{width:14px;height:14px;border-radius:50%;border:2px solid color-mix(in srgb,currentColor 22%,transparent);border-top-color:currentColor;animation:dsh-radar-spin .8s linear infinite;display:inline-block;flex:none;}",
      "@keyframes dsh-radar-spin{to{transform:rotate(360deg)}}",
      ".dsh-radar-sparkline{position:relative;height:2px;border-radius:999px;background:var(--dsw-alias-border-l1,rgba(0,0,0,.06));overflow:hidden;}",
      ".dsh-radar-sparkline::after{content:'';position:absolute;inset:0;width:36%;background:var(--dsw-alias-state-business-primary,#2b6cf6);border-radius:999px;animation:dsh-radar-slide 1.5s ease-in-out infinite;}",
      "@keyframes dsh-radar-slide{0%{transform:translateX(-100%)}100%{transform:translateX(380%)}}",
      ".dsh-radar-section{margin-top:24px;}",
      ".dsh-radar-section-head{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:12px;}",
      ".dsh-radar-section-title{display:flex;align-items:center;gap:8px;font-size:14px;font-weight:650;margin:0;}",
      ".dsh-radar-count{font-size:11.5px;font-weight:600;color:var(--dsw-alias-label-tertiary,#7a8190);background:var(--dsw-alias-interactive-bg-hover,rgba(0,0,0,.05));border-radius:999px;padding:2px 8px;}",
      ".dsh-radar-controls{display:flex;align-items:center;gap:8px;flex-wrap:wrap;}",
      ".dsh-radar-toggle{appearance:none;border:1px solid var(--dsw-alias-border-l2,rgba(0,0,0,.12));background:var(--dsw-alias-bg-base,#fff);color:var(--dsw-alias-label-secondary,#5b6472);font:inherit;font-size:12px;font-weight:550;height:32px;padding:0 11px;border-radius:8px;cursor:pointer;display:inline-flex;align-items:center;gap:6px;}",
      ".dsh-radar-toggle[aria-pressed='true']{background:color-mix(in srgb,var(--radar-accent) 11%,transparent);border-color:color-mix(in srgb,var(--radar-accent) 45%,transparent);color:var(--radar-accent);}",
      ".dsh-radar-controls .dsh-radar-select{height:32px;font-size:12px;width:auto;min-width:132px;padding:0 8px;}",
      ".dsh-radar-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;}",
      ".dsh-radar-offer{display:flex;flex-direction:column;gap:9px;border:1px solid var(--dsw-alias-border-l2,rgba(0,0,0,.09));border-radius:13px;padding:14px 15px;background:var(--dsw-alias-bg-base,#fff);transition:border-color .12s,box-shadow .12s;min-width:0;}",
      ".dsh-radar-offer:hover{border-color:var(--dsw-alias-border-l3,rgba(0,0,0,.16));}",
      ".dsh-radar-offer-top{display:flex;align-items:flex-start;justify-content:space-between;gap:10px;}",
      ".dsh-radar-offer-title{margin:0;font-size:13.5px;font-weight:640;line-height:1.35;}",
      ".dsh-radar-offer-title a{color:inherit;text-decoration:none;}",
      ".dsh-radar-offer-title a:hover{text-decoration:underline;}",
      ".dsh-radar-offer-company{font-size:12px;color:var(--dsw-alias-label-secondary,#5b6472);margin-top:2px;}",
      ".dsh-radar-score{flex:none;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;min-width:52px;height:52px;border-radius:11px;background:var(--dsw-alias-interactive-bg-hover,rgba(0,0,0,.05));}",
      ".dsh-radar-score b{font-size:15px;font-weight:700;line-height:1;}",
      ".dsh-radar-score span{font-size:8.5px;text-transform:uppercase;letter-spacing:.05em;opacity:.72;}",
      ".dsh-radar-score[data-tone='success']{background:color-mix(in srgb,var(--dsw-alias-state-success-primary,#1a9e63) 13%,transparent);color:var(--dsw-alias-state-success-primary,#1a9e63);}",
      ".dsh-radar-score[data-tone='info']{background:color-mix(in srgb,var(--dsw-alias-state-business-primary,#2b6cf6) 12%,transparent);color:var(--dsw-alias-state-business-primary,#2b6cf6);}",
      ".dsh-radar-score[data-tone='warn']{background:color-mix(in srgb,var(--dsw-alias-state-warn-primary,#c98a0a) 15%,transparent);color:var(--dsw-alias-state-warn-label,#a06c00);}",
      ".dsh-radar-score[data-tone='muted']{color:var(--dsw-alias-label-tertiary,#7a8190);}",
      ".dsh-radar-new{display:inline-flex;align-items:center;gap:4px;height:18px;padding:0 7px;border-radius:999px;font-size:9.5px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;background:color-mix(in srgb,var(--dsw-alias-state-success-primary,#1a9e63) 15%,transparent);color:var(--dsw-alias-state-success-primary,#1a9e63);}",
      ".dsh-radar-meta{display:flex;flex-wrap:wrap;gap:4px 10px;font-size:11.5px;color:var(--dsw-alias-label-tertiary,#7a8190);}",
      ".dsh-radar-meta span{display:inline-flex;align-items:center;gap:4px;min-width:0;}",
      ".dsh-radar-summary{margin:0;font-size:12px;line-height:1.55;color:var(--dsw-alias-label-secondary,#5b6472);display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;}",
      ".dsh-radar-tags{display:flex;flex-wrap:wrap;gap:5px;}",
      ".dsh-radar-tag{font-size:10.5px;font-weight:550;padding:2px 7px;border-radius:6px;background:color-mix(in srgb,var(--dsw-alias-brand-primary,#3b6cf6) 9%,transparent);color:var(--dsw-alias-state-business-primary,#2b6cf6);white-space:nowrap;}",
      ".dsh-radar-tag[data-miss='true']{background:var(--dsw-alias-interactive-bg-hover,rgba(0,0,0,.05));color:var(--dsw-alias-label-tertiary,#7a8190);}",
      ".dsh-radar-offer-foot{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-top:auto;padding-top:2px;}",
      ".dsh-radar-link{display:inline-flex;align-items:center;gap:5px;font-size:11.5px;font-weight:550;color:var(--dsw-alias-link,#2b6cf6);text-decoration:none;}",
      ".dsh-radar-link:hover{text-decoration:underline;}",
      ".dsh-radar-added{display:inline-flex;align-items:center;gap:5px;font-size:11.5px;color:var(--dsw-alias-state-success-primary,#1a9e63);font-weight:550;}",
      ".dsh-radar-empty{display:flex;flex-direction:column;align-items:center;gap:10px;text-align:center;padding:44px 24px;border:1px dashed var(--dsw-alias-border-l2,rgba(0,0,0,.14));border-radius:14px;color:var(--dsw-alias-label-tertiary,#7a8190);}",
      ".dsh-radar-empty h3{margin:0;font-size:14.5px;color:var(--dsw-alias-label-primary,#16181d);}",
      ".dsh-radar-empty p{margin:0;font-size:12.5px;line-height:1.6;max-width:420px;}",
      ".dsh-radar-steps{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-top:18px;width:100%;max-width:640px;text-align:left;}",
      ".dsh-radar-step{border:1px solid var(--dsw-alias-border-l1,rgba(0,0,0,.07));border-radius:10px;padding:10px 11px;background:var(--dsw-alias-bg-layer-1,#fafbfc);font-size:11.5px;line-height:1.5;}",
      ".dsh-radar-step b{display:block;font-size:12px;color:var(--dsw-alias-label-primary,#16181d);margin-bottom:2px;}",
      ".dsh-radar-history{margin-top:24px;border-top:1px solid var(--dsw-alias-border-l1,rgba(0,0,0,.06));padding-top:16px;}",
      ".dsh-radar-history-list{display:flex;flex-direction:column;gap:4px;}",
      ".dsh-radar-history-row{display:flex;align-items:center;gap:10px;border-radius:9px;padding:7px 9px;border:1px solid transparent;background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer;width:100%;}",
      ".dsh-radar-history-row:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(0,0,0,.04));}",
      ".dsh-radar-history-row[data-active='true']{background:var(--dsw-alias-bg-layer-1,#fafbfc);border-color:var(--dsw-alias-border-l2,rgba(0,0,0,.09));}",
      ".dsh-radar-history-site{font-size:12.5px;font-weight:550;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}",
      ".dsh-radar-history-meta{font-size:11px;color:var(--dsw-alias-label-caption,#8b93a1);white-space:nowrap;margin-left:auto;}",
      ".dsh-radar-dot{width:6px;height:6px;border-radius:50%;background:var(--dsw-alias-label-caption,#8b93a1);flex:none;}",
      ".dsh-radar-dot[data-status='running']{background:var(--radar-accent);animation:dsh-radar-pulse 1.4s ease-in-out infinite;}",
      ".dsh-radar-dot[data-status='succeeded']{background:var(--dsw-alias-state-success-primary,#1a9e63);}",
      ".dsh-radar-dot[data-status='failed'],.dsh-radar-dot[data-status='interrupted']{background:var(--dsw-alias-state-error-primary,#cf3535);}",
      "@keyframes dsh-radar-pulse{0%,100%{opacity:1}50%{opacity:.35}}",
      ".dsh-radar-sr{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0;}",
      ".dsh-radar-loading{display:flex;align-items:center;justify-content:center;gap:9px;padding:80px 20px;color:var(--dsw-alias-label-tertiary,#7a8190);font-size:13px;}",
      "@media (prefers-reduced-motion:reduce){.dsh-radar-spinner,.dsh-radar-sparkline::after,.dsh-radar-dot{animation:none!important;}}",
      ".dsh-radar-error{border:1px solid color-mix(in srgb,var(--dsw-alias-state-error-primary,#cf3535) 28%,transparent);background:color-mix(in srgb,var(--dsw-alias-state-error-primary,#cf3535) 7%,transparent);color:var(--dsw-alias-state-error-primary,#cf3535);border-radius:12px;padding:12px 14px;font-size:12.5px;line-height:1.55;margin-top:16px;}",
      ".dsh-radar-note{margin:10px 0 0;font-size:12px;line-height:1.6;color:var(--dsw-alias-label-secondary,#5b6472);border-left:2px solid var(--dsw-alias-border-l2,rgba(0,0,0,.12));padding-left:10px;}",
      "@media (max-width:900px){.dsh-radar-grid{grid-template-columns:1fr;}.dsh-radar-fields{grid-template-columns:1fr 1fr;}.dsh-radar-steps{grid-template-columns:1fr;}}",
      "@media (max-width:640px){.dsh-radar-wrap{padding:calc(16px + var(--dsh-frame-top-clearance,0px)) calc(14px + var(--dsh-frame-trailing-clearance,0px)) 40px calc(14px + var(--dsh-frame-leading-clearance,0px));}.dsh-radar-fields{grid-template-columns:1fr;}.dsh-radar-row{flex-wrap:wrap;}.dsh-radar-row .dsh-radar-site{flex-basis:100%;}.dsh-radar-row .dsh-radar-btn-primary{width:100%;}.dsh-radar-head{flex-direction:column;align-items:flex-start;}}",
    ].join("\n");

    function Icon({ name, size = 16 }) {
      const paths = {
        radar: [
          h("circle", { key: "a", cx: 12, cy: 12, r: 8.5 }),
          h("circle", { key: "b", cx: 12, cy: 12, r: 4.6 }),
          h("path", { key: "c", d: "M12 12l5.8-5.8" }),
          h("circle", { key: "d", cx: 12, cy: 12, r: 1.1, fill: "currentColor", stroke: "none" }),
          h("circle", { key: "e", cx: 16.4, cy: 8.6, r: 1.1, fill: "currentColor", stroke: "none" }),
        ],
        globe: [
          h("circle", { key: "a", cx: 12, cy: 12, r: 8.5 }),
          h("path", { key: "b", d: "M3.5 12h17M12 3.5c2.3 2.4 3.5 5.4 3.5 8.5S14.3 18.1 12 20.5C9.7 18.1 8.5 15.1 8.5 12S9.7 5.9 12 3.5Z" }),
        ],
        search: [
          h("circle", { key: "a", cx: 11, cy: 11, r: 6.5 }),
          h("path", { key: "b", d: "M16 16l4 4" }),
        ],
        spark: [h("path", { key: "a", d: "M12 3.5 13.7 9l5.5 1.7-5.5 1.7L12 18l-1.7-5.6L4.8 10.7 10.3 9 12 3.5Z" })],
        external: [
          h("path", { key: "a", d: "M14 4h6v6M20 4l-8.5 8.5" }),
          h("path", { key: "b", d: "M18.5 14.5v4A1.5 1.5 0 0 1 17 20H5.5A1.5 1.5 0 0 1 4 18.5V7a1.5 1.5 0 0 1 1.5-1.5h4" }),
        ],
        check: [h("path", { key: "a", d: "M4.5 12.5l5 5 10-11" })],
        plus: [h("path", { key: "a", d: "M12 5v14M5 12h14" })],
        alert: [
          h("path", { key: "a", d: "M12 3.8 21 20H3L12 3.8Z" }),
          h("path", { key: "b", d: "M12 9.5v4.2M12 17.2v.2" }),
        ],
        clock: [
          h("circle", { key: "a", cx: 12, cy: 12, r: 8.5 }),
          h("path", { key: "b", d: "M12 7.5V12l3 2" }),
        ],
        pin: [
          h("path", { key: "a", d: "M12 21s6.5-5.4 6.5-10a6.5 6.5 0 1 0-13 0C5.5 15.6 12 21 12 21Z" }),
          h("circle", { key: "b", cx: 12, cy: 11, r: 2.3 }),
        ],
        briefcase: [
          h("rect", { key: "a", x: 3, y: 7, width: 18, height: 13, rx: 2.5 }),
          h("path", { key: "b", d: "M8.5 7V5.6A1.6 1.6 0 0 1 10.1 4h3.8a1.6 1.6 0 0 1 1.6 1.6V7" }),
        ],
        refresh: [
          h("path", { key: "a", d: "M20 11a8 8 0 1 0-.9 4.2" }),
          h("path", { key: "b", d: "M20 4.5V11h-6.2" }),
        ],
        trash: [
          h("path", { key: "a", d: "M4.5 7h15M9.5 7V5.2A1.2 1.2 0 0 1 10.7 4h2.6a1.2 1.2 0 0 1 1.2 1.2V7" }),
          h("path", { key: "b", d: "M6.5 7l.8 12.2A1.8 1.8 0 0 0 9.1 21h5.8a1.8 1.8 0 0 0 1.8-1.8L17.5 7" }),
        ],
        x: [h("path", { key: "a", d: "M6 6l12 12M18 6 6 18" })],
      };
      return h("svg", {
        width: size,
        height: size,
        viewBox: "0 0 24 24",
        fill: "none",
        stroke: "currentColor",
        strokeWidth: 1.7,
        strokeLinecap: "round",
        strokeLinejoin: "round",
        "aria-hidden": "true",
      }, paths[name] || paths.radar);
    }

    function formatDate(iso) {
      if (!iso) return "";
      const date = new Date(iso);
      if (Number.isNaN(date.getTime())) return String(iso);
      return date.toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" });
    }

    function formatTime(iso) {
      if (!iso) return "";
      const date = new Date(iso);
      if (Number.isNaN(date.getTime())) return "";
      return date.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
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

    function hostOf(url) {
      try {
        return new URL(url).hostname.replace(/^www\./, "");
      } catch {
        return url || "";
      }
    }

    function isCancelled(search) {
      return Boolean(search && search.status === "failed" && /annul[ée]e/i.test(search.error || ""));
    }

    function statusOf(search) {
      return isCancelled(search) ? "cancelled" : search.status;
    }

    function scoreTone(score) {
      if (score >= 75) return "success";
      if (score >= 55) return "info";
      if (score >= 40) return "warn";
      return "muted";
    }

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

    function ScoreBadge({ score }) {
      return h("div", { className: "dsh-radar-score", "data-tone": scoreTone(score), title: "Correspondance estimée avec ton CV" },
        h("b", null, score + "%"),
        h("span", null, "score"),
      );
    }

    function OfferCard({ offer, careerOk, imported, pending, onImport }) {
      const href = offer.url && /^https?:\/\//i.test(offer.url) ? offer.url : "";
      return h("article", { className: "dsh-radar-offer" },
        h("div", { className: "dsh-radar-offer-top" },
          h("div", { style: { minWidth: 0 } },
            h("h3", { className: "dsh-radar-offer-title" },
              href ? h("a", { href, target: "_blank", rel: "noreferrer" }, offer.title) : offer.title,
            ),
            h("div", { className: "dsh-radar-offer-company" }, offer.company || "Entreprise non précisée"),
          ),
          h("div", { style: { display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "5px" } },
            h(ScoreBadge, { score: offer.matchScore }),
            offer.isNew ? h("span", { className: "dsh-radar-new" }, "Nouveau") : null,
          ),
        ),
        h("div", { className: "dsh-radar-meta" },
          offer.location ? h("span", null, h(Icon, { name: "pin", size: 12 }), offer.location) : null,
          offer.contract ? h("span", null, h(Icon, { name: "briefcase", size: 12 }), offer.contract) : null,
          offer.postedAt ? h("span", null, h(Icon, { name: "clock", size: 12 }), formatDate(offer.postedAt)) : null,
        ),
        offer.summary ? h("p", { className: "dsh-radar-summary" }, offer.summary) : null,
        (offer.matchedSkills && offer.matchedSkills.length > 0) || (offer.missingSkills && offer.missingSkills.length > 0)
          ? h("div", { className: "dsh-radar-tags" },
              (offer.matchedSkills || []).slice(0, 6).map((skill, index) => h("span", { key: "m" + index, className: "dsh-radar-tag" }, skill)),
              (offer.missingSkills || []).slice(0, 3).map((skill, index) => h("span", { key: "x" + index, className: "dsh-radar-tag", "data-miss": "true", title: "Exigence absente du CV" }, "– " + skill)),
            )
          : null,
        h("div", { className: "dsh-radar-offer-foot" },
          href
            ? h("a", { className: "dsh-radar-link", href, target: "_blank", rel: "noreferrer", "aria-label": "Ouvrir l’offre : " + offer.title }, h(Icon, { name: "external", size: 12 }), "Ouvrir l’offre")
            : h("span", { className: "dsh-radar-link", style: { color: "var(--dsw-alias-label-tertiary,#7a8190)" } }, "Lien non trouvé"),
          careerOk
            ? (imported
                ? h("span", { className: "dsh-radar-added" }, h(Icon, { name: "check", size: 12 }), "Ajoutée aux candidatures")
                : h("button", { type: "button", className: "dsh-radar-btn dsh-radar-btn-sm", disabled: Boolean(pending), onClick: () => onImport(offer) },
                    pending ? h("span", { className: "dsh-radar-spinner" }) : h(Icon, { name: "plus", size: 12 }),
                    pending ? "Ajout…" : "Ajouter aux candidatures"))
            : null,
        ),
        offer.reason ? h("p", { className: "dsh-radar-hint", style: { margin: 0 } }, offer.reason) : null,
      );
    }

    function useElapsed(startedAt, running) {
      const [now, setNow] = useState(Date.now());
      useEffect(() => {
        if (!running) return undefined;
        const timer = window.setInterval(() => setNow(Date.now()), 1000);
        return () => window.clearInterval(timer);
      }, [running]);
      if (!startedAt) return "";
      const seconds = Math.max(0, Math.round(((running ? now : Date.now()) - new Date(startedAt).getTime()) / 1000));
      const minutes = Math.floor(seconds / 60);
      const rest = seconds % 60;
      return minutes > 0 ? `${minutes} min ${String(rest).padStart(2, "0")} s` : `${rest} s`;
    }

    function RadarPage(props) {
      const [snapshot, setSnapshot] = useState(props && props.initialSnapshot ? props.initialSnapshot : null);
      const [loadError, setLoadError] = useState(null);
      const [form, setForm] = useState({ siteUrl: "", keywords: "", location: "", language: "fr", sinceDays: 30 });
      const [periods, setPeriods] = useState(readPeriodMap);
      const [busy, setBusy] = useState(null);
      const [flash, setFlash] = useState(null);
      const [activeId, setActiveId] = useState(null);
      const [onlyNew, setOnlyNew] = useState(false);
      const [minScore, setMinScore] = useState(0);
      const [careerOk, setCareerOk] = useState(false);
      const [imported, setImported] = useState({});
      const [lastLoadAt, setLastLoadAt] = useState(null);
      const prevActiveRef = useRef(null);

      const load = useCallback(async () => {
        try {
          const next = await apiFetch("/state");
          if (!next || !Array.isArray(next.searches) || !next.cvs || !Array.isArray(next.cvs.fr) || !Array.isArray(next.cvs.en)) {
            throw new Error("Réponse inattendue du service Veille emploi.");
          }
          setSnapshot(next);
          setLoadError(null);
          setLastLoadAt(Date.now());
          setActiveId((current) => {
            if (current && next.searches.some((search) => search.id === current)) return current;
            return next.searches.length > 0 ? next.searches[0].id : null;
          });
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

      useEffect(() => {
        let cancelled = false;
        const check = () => {
          fetch(CAREER_API + "/state")
            .then((response) => { if (!cancelled) setCareerOk(response.ok); })
            .catch(() => { if (!cancelled) setCareerOk(false); });
        };
        check();
        window.addEventListener("focus", check);
        return () => { cancelled = true; window.removeEventListener("focus", check); };
      }, []);

      const searches = snapshot ? snapshot.searches : [];
      const selected = useMemo(() => {
        if (searches.length === 0) return null;
        return searches.find((search) => search.id === activeId) || searches[0];
      }, [searches, activeId]);
      const activeRun = useMemo(() => {
        const id = snapshot && snapshot.active;
        return id ? searches.find((search) => search.id === id) || null : null;
      }, [searches, snapshot]);
      const running = Boolean(activeRun);
      const canCancel = Boolean(activeRun && activeRun.stage && !/Préparation|Lecture des CV|Création de l’agent/.test(activeRun.stage));
      const elapsed = useElapsed(activeRun ? activeRun.startedAt : null, running);

      useEffect(() => {
        if (!snapshot) return;
        const activeNow = snapshot.active || null;
        const previous = prevActiveRef.current;
        prevActiveRef.current = activeNow;
        if (!previous || activeNow) return;
        const finished = snapshot.searches.find((search) => search.id === previous);
        if (!finished) return;
        const count = finished.offers.length;
        setFlash({
          kind: isCancelled(finished) || finished.status === "succeeded" ? "success" : "error",
          message: isCancelled(finished)
            ? "Recherche annulée."
            : finished.status === "succeeded"
              ? "Recherche terminée sur " + hostOf(finished.siteUrl) + " — " + count + " offre" + (count > 1 ? "s" : "") + " retenue" + (count > 1 ? "s" : "") + "."
              : "La recherche a échoué : " + (finished.error || "erreur inconnue"),
        });
        if (!activeId || activeId === previous) setActiveId(finished.id);
      }, [snapshot, activeId]);

      const updateForm = (patch) => setForm((current) => ({ ...current, ...patch }));

      const submit = async (overrides) => {
        if (running) {
          setFlash({ kind: "success", message: "Une recherche est déjà en cours ; attends la fin ou annule-la depuis le bandeau." });
          return;
        }
        const values = { ...form, ...(overrides || {}) };
        let site = String(values.siteUrl || "").trim();
        if (site === "") {
          setFlash({ kind: "error", message: "Indique l’adresse du site à explorer (ex. rekrute.com)." });
          return;
        }
        if (!/^https?:\/\//i.test(site)) site = "https://" + site;
        setBusy("search");
        setFlash(null);
        try {
          const result = await apiFetch("/search", {
            method: "POST",
            body: JSON.stringify({
              siteUrl: site,
              keywords: values.keywords,
              location: values.location,
              language: values.language,
              sinceDays: Number(values.sinceDays) || 0,
            }),
          });
          const days = Number(values.sinceDays) || 0;
          setPeriods((current) => {
            const next = { ...current, [result.search.id]: days };
            writePeriodMap(next);
            return next;
          });
          setActiveId(result.search.id);
          setOnlyNew(false);
          setMinScore(0);
          setFlash({ kind: "success", message: "Recherche lancée sur " + hostOf(site) + ". DeepSeek lit tes CV et explore le site ; tu peux continuer à travailler." });
          await load();
        } catch (error) {
          setFlash({ kind: "error", message: error instanceof Error ? error.message : String(error) });
        } finally {
          setBusy(null);
        }
      };

      const submitHandler = (event) => {
        event.preventDefault();
        void submit();
      };

      const rerun = () => {
        if (!selected) return;
        void submit({
          siteUrl: selected.siteUrl,
          keywords: selected.keywords,
          location: selected.location,
          language: selected.language,
          sinceDays: Number(selected.sinceDays) || periods[selected.id] || 0,
        });
      };

      const cancel = async () => {
        if (!activeRun) return;
        if (!canCancel) {
          setFlash({ kind: "success", message: "La recherche démarre : l’annulation sera possible dès que l’agent explore le site." });
          return;
        }
        setBusy("cancel");
        try {
          await apiFetch("/searches/" + encodeURIComponent(activeRun.id) + "/cancel", { method: "POST", body: "{}" });
          setFlash({ kind: "success", message: "Annulation demandée…" });
          await load();
        } catch (error) {
          setFlash({ kind: "error", message: error instanceof Error ? error.message : String(error) });
        } finally {
          setBusy(null);
        }
      };

      const removeSearch = async (search) => {
        if (!window.confirm("Supprimer cette recherche et ses résultats ?")) return;
        try {
          await apiFetch("/searches/" + encodeURIComponent(search.id), { method: "DELETE" });
          if (activeId === search.id) setActiveId(null);
          await load();
        } catch (error) {
          setFlash({ kind: "error", message: error instanceof Error ? error.message : String(error) });
        }
      };

      const importToCareer = async (offer) => {
        if (!careerOk) return;
        setBusy("import:" + offer.id);
        try {
          const response = await fetch(CAREER_API + "/offers", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({
              offer: {
                title: offer.title,
                company: offer.company,
                url: offer.url || "",
                language: offer.language || "fr",
                status: "a_postuler",
                text: [offer.summary, offer.reason ? "Correspondance : " + offer.reason : "", "Source : Job Radar — " + selected.siteUrl]
                  .filter(Boolean)
                  .join("\n\n"),
                notes: "Repérée par Job Radar le " + formatDate(new Date().toISOString()) + " (" + offer.matchScore + "%).",
              },
            }),
          });
          if (!response.ok) {
            let message = "HTTP " + response.status;
            try {
              const body = await response.json();
              if (body && body.error && body.error.message) message = body.error.message;
            } catch {
              // keep HTTP status
            }
            throw new Error(message);
          }
          setImported((current) => ({ ...current, [offer.key || offer.id]: true }));
          setFlash({ kind: "success", message: "« " + offer.title + " » ajoutée aux candidatures." });
        } catch (error) {
          setFlash({ kind: "error", message: "Impossible d’ajouter aux candidatures : " + (error instanceof Error ? error.message : String(error)) });
        } finally {
          setBusy(null);
        }
      };

      const offers = selected ? selected.offers : [];
      const periodDays = selected ? (Number(selected.sinceDays) || periods[selected.id] || 0) : 0;
      const offersInPeriod = offers.filter((offer) => isOfferInPeriod(offer, periodDays));
      const periodHidden = Math.max(offers.length - offersInPeriod.length, (selected && selected.periodFiltered) || 0);
      const filtered = offersInPeriod.filter((offer) => (onlyNew ? offer.isNew : true) && offer.matchScore >= minScore);
      const totalOffers = searches.reduce((sum, search) => sum + search.offers.length, 0);
      const totalNew = searches.reduce((sum, search) => sum + search.offers.filter((offer) => offer.isNew).length, 0);
      const cvCount = snapshot ? snapshot.cvs.fr.length + snapshot.cvs.en.length : 0;

      if (!snapshot && !loadError) {
        return h("div", { className: "dsh-radar" },
          h("div", { className: "dsh-radar-wrap" },
            h("div", { className: "dsh-radar-loading" }, h("span", { className: "dsh-radar-spinner" }), "Chargement de la veille emploi…"),
          ),
        );
      }

      const head = h("header", { className: "dsh-radar-head" },
        h("div", null,
          h("h2", { className: "dsh-radar-title" }, h(Icon, { name: "radar", size: 19 }), "Veille emploi"),
          h("p", { className: "dsh-radar-sub" },
            searches.length === 0
              ? "Colle l’adresse d’un site d’emploi : DeepSeek lit tes CV, explore le site et note chaque offre selon ton profil."
              : totalOffers + " offre" + (totalOffers > 1 ? "s" : "") + " repérée" + (totalOffers > 1 ? "s" : "") + " · " + totalNew + " nouvelle" + (totalNew > 1 ? "s" : "") + (cvCount > 0 ? " · " + cvCount + " CV disponibles" : ""),
          ),
        ),
      );

      const formCard = h("form", { className: "dsh-radar-form", onSubmit: submitHandler },
        h("div", { className: "dsh-radar-row" },
          h("div", { className: "dsh-radar-site" },
            h("span", { className: "dsh-radar-site-ico" }, h(Icon, { name: "globe", size: 15 })),
            h("input", {
              className: "dsh-radar-input dsh-radar-input-url",
              type: "text",
              inputMode: "url",
              placeholder: "https://www.rekrute.com",
              value: form.siteUrl,
              onChange: (event) => updateForm({ siteUrl: event.target.value }),
              "aria-label": "Adresse du site d’emploi",
            }),
          ),
          h("button", { type: "submit", className: "dsh-radar-btn dsh-radar-btn-primary", disabled: Boolean(busy) || running || !form.siteUrl.trim() },
            busy === "search" ? h("span", { className: "dsh-radar-spinner" }) : h(Icon, { name: "search", size: 15 }),
            busy === "search" ? "Lancement…" : "Chercher les offres",
          ),
        ),
        h("div", { className: "dsh-radar-chips" },
          h("span", { className: "dsh-radar-label", style: { marginRight: "2px" } }, "Raccourcis"),
          SITE_PRESETS.map((preset) => h("button", {
            key: preset.label,
            type: "button",
            className: "dsh-radar-chip",
            "data-active": form.siteUrl === preset.url ? "true" : "false",
            "aria-pressed": form.siteUrl === preset.url ? "true" : "false",
            onClick: () => updateForm({ siteUrl: preset.url }),
          }, preset.label)),
        ),
        h("div", { className: "dsh-radar-fields" },
          h("label", { className: "dsh-radar-field" },
            h("span", { className: "dsh-radar-label" }, "Mots-clés (optionnel)"),
            h("input", {
              className: "dsh-radar-input",
              placeholder: "ex. développeur full stack",
              value: form.keywords,
              onChange: (event) => updateForm({ keywords: event.target.value }),
            }),
          ),
          h("label", { className: "dsh-radar-field" },
            h("span", { className: "dsh-radar-label" }, "Lieu (optionnel)"),
            h("input", {
              className: "dsh-radar-input",
              placeholder: "ex. Tanger, Casablanca, remote",
              value: form.location,
              onChange: (event) => updateForm({ location: event.target.value }),
            }),
          ),
          h("label", { className: "dsh-radar-field" },
            h("span", { className: "dsh-radar-label" }, "Période"),
            h("select", {
              className: "dsh-radar-select",
              value: String(form.sinceDays),
              onChange: (event) => updateForm({ sinceDays: Number(event.target.value) }),
            },
              PERIODS.map((period) => h("option", { key: period.value, value: String(period.value) }, period.label)),
            ),
          ),
          h("label", { className: "dsh-radar-field" },
            h("span", { className: "dsh-radar-label", title: "Langue des résumés, des raisons de correspondance et du CV généré lors de l’import" }, "Résumés en"),
            h("select", {
              className: "dsh-radar-select",
              title: "Langue des résumés et du CV généré ; ne filtre pas les offres par langue",
              value: form.language,
              onChange: (event) => updateForm({ language: event.target.value }),
            },
              h("option", { value: "fr" }, "Français"),
              h("option", { value: "en" }, "English"),
            ),
          ),
        ),
        h("p", { className: "dsh-radar-hint" },
          "DeepSeek lit une sélection de tes CV (CV_FR / CV_EN), explore le site et les pages publiques, puis écrit pour chaque offre un score de correspondance, les points forts et les manques. Les offres déjà vues lors d’une recherche précédente ne sont plus marquées « Nouveau ».",
          snapshot && snapshot.limits ? " Limite : " + snapshot.limits.maxOffers + " offres, " + snapshot.limits.maxRunMinutes + " min par recherche." : "",
        ),
      );

      const flashLine = flash
        ? h("p", { className: "dsh-radar-flash", "data-kind": flash.kind, role: flash.kind === "error" ? "alert" : "status" }, flash.message)
        : null;

      const runCard = running
        ? h("div", { className: "dsh-radar-run" },
            h("div", { className: "dsh-radar-run-top" },
              h("div", { className: "dsh-radar-run-title" },
                h("span", { className: "dsh-radar-spinner" }),
                "Recherche en cours sur " + hostOf(activeRun.siteUrl),
              ),
              h("div", { style: { display: "flex", alignItems: "center", gap: "10px" } },
                h("span", { className: "dsh-radar-history-meta" }, elapsed),
                h("button", {
                  type: "button",
                  className: "dsh-radar-btn dsh-radar-btn-sm dsh-radar-btn-ghost",
                  disabled: busy === "cancel" || !canCancel,
                  title: canCancel ? "Annuler cette recherche" : "L’annulation sera disponible dès le démarrage de l’agent",
                  onClick: cancel,
                }, h(Icon, { name: "x", size: 12 }), "Annuler"),
              ),
            ),
            h("div", { className: "dsh-radar-sparkline" }),
            h("p", { className: "dsh-radar-run-stage", role: "status" },
              activeRun.stage || "Préparation…",
              activeRun.keywords ? " · mots-clés : " + activeRun.keywords : "",
              activeRun.location ? " · lieu : " + activeRun.location : "",
            ),
            h("p", { className: "dsh-radar-hint" }, "Tu peux continuer à travailler : le résultat apparaîtra ici dès la fin de la recherche. La recherche reste visible même si tu consultes une autre entrée de l’historique."),
          )
        : null;

      const errorCard = selected && (selected.status === "failed" || selected.status === "interrupted") && selected.error && !isCancelled(selected)
        ? h("div", { className: "dsh-radar-error" },
            h("strong", null, "La recherche a échoué. "),
            selected.error,
            h("div", { style: { marginTop: "8px" } },
              h("button", { type: "button", className: "dsh-radar-btn dsh-radar-btn-sm", onClick: rerun, disabled: Boolean(busy) || running }, h(Icon, { name: "refresh", size: 12 }), "Réessayer"),
            ),
          )
        : null;

      const showResults = Boolean(selected && (offers.length > 0 || selected.status === "succeeded"))

      const resultsHead = selected
        ? h("div", { className: "dsh-radar-section-head" },
            h("div", { style: { display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" } },
              h("h3", { className: "dsh-radar-section-title" }, h(Icon, { name: "briefcase", size: 15 }), "Offres trouvées"),
              h("span", { className: "dsh-radar-count" }, filtered.length + " / " + offersInPeriod.length),
              selected.newCount > 0 ? h("span", { className: "dsh-radar-new" }, selected.newCount + " nouveau" + (selected.newCount > 1 ? "x" : "")) : null,
              h("span", { className: "dsh-radar-history-meta" },
                hostOf(selected.siteUrl) + " · " + timeAgo(selected.startedAt) +
                " · " + periodLabel(periodDays) +
                (periodHidden > 0 ? " · " + periodHidden + " hors période" : "") +
                (selected.profileFiles && selected.profileFiles.length > 0 ? " · " + selected.profileFiles.length + " CV lus" : "") +
                (isCancelled(selected) ? " · annulée" : ""),
              ),
            ),
            h("div", { className: "dsh-radar-controls" },
              h("button", {
                type: "button",
                className: "dsh-radar-toggle",
                "aria-pressed": onlyNew ? "true" : "false",
                onClick: () => setOnlyNew((value) => !value),
              }, h(Icon, { name: "spark", size: 12 }), "Nouvelles seulement"),
              h("select", {
                className: "dsh-radar-select",
                value: String(minScore),
                onChange: (event) => setMinScore(Number(event.target.value)),
                "aria-label": "Score minimum",
              },
                h("option", { value: "0" }, "Tous les scores"),
                h("option", { value: "50" }, "50 % et +"),
                h("option", { value: "70" }, "70 % et +"),
                h("option", { value: "85" }, "85 % et +"),
              ),
              h("button", { type: "button", className: "dsh-radar-btn dsh-radar-btn-sm", onClick: rerun, disabled: Boolean(busy) || running, title: "Relancer la même recherche" }, h(Icon, { name: "refresh", size: 12 }), "Relancer"),
            ),
          )
        : null;

      let resultsBody;
      if (!selected) {
        resultsBody = h("div", { className: "dsh-radar-empty" },
          h(Icon, { name: "radar", size: 30 }),
          h("h3", null, "Aucune recherche pour l’instant"),
          h("p", null, "Colle l’adresse d’un site d’emploi ci-dessus. DeepSeek utilise tes CV comme profil de référence et te ramène les offres qui te correspondent vraiment."),
          h("div", { className: "dsh-radar-steps" },
            h("div", { className: "dsh-radar-step" }, h("b", null, "1. Le site"), "Rekrute, Emploi.ma, LinkedIn Jobs, le site carrières d’une entreprise…"),
            h("div", { className: "dsh-radar-step" }, h("b", null, "2. Tes CV"), "Le profil est extrait de CV_FR et CV_EN : compétences, expériences, niveau."),
            h("div", { className: "dsh-radar-step" }, h("b", null, "3. Le tri"), "Chaque offre reçoit un score, les compétences couvertes et ce qui manque."),
          ),
        );
      } else if (offers.length === 0 && selected.status === "succeeded") {
        resultsBody = h("div", { className: "dsh-radar-empty" },
          h(Icon, { name: "search", size: 28 }),
          h("h3", null, "Aucune offre retenue"),
          h("p", null, selected.notes || "L’agent n’a trouvé aucune offre vérifiable sur ce site. Essaie une page de recherche dédiée (ex. rekrute.com/offres-emploi) ou ajoute des mots-clés."),
        );
      } else {
        resultsBody = h("div", { className: "dsh-radar-grid" },
          filtered.map((offer) => h(OfferCard, {
            key: offer.id,
            offer,
            careerOk,
            imported: Boolean(imported[offer.key] || imported[offer.id]),
            pending: busy === "import:" + offer.id,
            onImport: importToCareer,
          })),
        );
        if (filtered.length === 0) {
          resultsBody = h("div", { className: "dsh-radar-empty" },
            h(Icon, { name: "search", size: 26 }),
            h("h3", null, "Aucun résultat avec ces filtres"),
            h("p", null, "Désactive « Nouvelles seulement », élargis la période ou baisse le score minimum."),
          );
        }
      }

      const notes = h("div", null,
        selected && selected.notes && offers.length > 0 ? h("p", { className: "dsh-radar-note" }, selected.notes) : null,
        selected && offers.length > 0 && !careerOk
          ? h("p", { className: "dsh-radar-hint", style: { marginTop: "8px" } }, "Le plugin Candidatures (Career Studio) n’est pas actif : l’import d’une offre est désactivé.")
          : null,
      );

      const history = searches.length > 1
        ? h("section", { className: "dsh-radar-history" },
            h("div", { className: "dsh-radar-section-head" },
              h("h3", { className: "dsh-radar-section-title" }, h(Icon, { name: "clock", size: 14 }), "Historique"),
              h("span", { className: "dsh-radar-count" }, searches.length + " recherche" + (searches.length > 1 ? "s" : "")),
            ),
            h("div", { className: "dsh-radar-history-list" },
              searches.map((search) => h("div", { key: search.id, style: { display: "flex", alignItems: "center", gap: "4px" } },
                h("button", {
                  type: "button",
                  className: "dsh-radar-history-row",
                  "data-active": search.id === (selected ? selected.id : "") ? "true" : "false",
                  "aria-current": search.id === (selected ? selected.id : "") ? "true" : undefined,
                  onClick: () => setActiveId(search.id),
                },
                  h("span", { className: "dsh-radar-dot", "data-status": statusOf(search), "aria-hidden": "true" }),
                  h("span", { className: "dsh-radar-sr" }, { running: "en cours", succeeded: "terminée", failed: "en échec", interrupted: "interrompue", cancelled: "annulée" }[statusOf(search)] + " — "),
                  h("span", { className: "dsh-radar-history-site" }, hostOf(search.siteUrl)),
                  h("span", { className: "dsh-radar-history-meta" }, search.offers.length + " offre" + (search.offers.length > 1 ? "s" : "") + " · " + timeAgo(search.startedAt)),
                ),
                h("button", {
                  type: "button",
                  className: "dsh-radar-btn dsh-radar-btn-sm dsh-radar-btn-ghost",
                  title: "Supprimer cette recherche",
                  "aria-label": "Supprimer la recherche sur " + hostOf(search.siteUrl),
                  disabled: search.status === "running",
                  onClick: () => removeSearch(search),
                }, h(Icon, { name: "trash", size: 12 })),
              )),
            ),
          )
        : null;

      return h("div", { className: "dsh-radar" },
        h("div", { className: "dsh-radar-wrap" },
          head,
          loadError && !snapshot ? h("div", { className: "dsh-radar-error" }, "Impossible de charger l’état : " + loadError) : null,
          loadError && snapshot
            ? h("p", { className: "dsh-radar-flash", "data-kind": "error", role: "status" },
                "Mise à jour impossible (" + (lastLoadAt ? formatTime(lastLoadAt) : "données précédentes") + ") : " + loadError + " ",
                h("button", { type: "button", className: "dsh-radar-btn dsh-radar-btn-sm", style: { marginLeft: "8px" }, onClick: () => { void load(); } }, "Réessayer"),
              )
            : null,
          formCard,
          flashLine,
          runCard,
          errorCard,
          !selected
            ? h("section", { className: "dsh-radar-section" }, resultsBody)
            : showResults
              ? h("section", { className: "dsh-radar-section" }, resultsHead, resultsBody, notes)
              : null,
          history,
        ),
      );
    }

    function RadarIcon({ size }) {
      return h(Icon, { name: "radar", size: size || 16 });
    }

    function apply(ctx) {
      ctx.effect(() => {
        const tag = document.createElement("style");
        tag.setAttribute("data-plugin", "@ali/dsh-job-radar");
        tag.textContent = CSS;
        document.head.appendChild(tag);
        return () => { tag.remove(); };
      }, "@ali/dsh-job-radar: styles");

      ctx.slots.inject("main", () => ctx.slots.register({
        name: "main",
        key: PANEL_ID,
      }, RadarPage));

      ctx.slots.inject("sidebar.panellist", () => ctx.slots.register({
        name: "sidebar.panellist",
        id: PANEL_ID,
        order: 11,
        label: "Veille emploi",
      }, RadarIcon));
    }

    exports.__testing = { RadarPage, OfferCard, ScoreBadge, scoreTone };
    exports.inject = ["slots", "layout"];
    exports.apply = apply;
    return module.exports;
  },
});
