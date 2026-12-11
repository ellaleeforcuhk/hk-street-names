(function () {
  "use strict";

  var ROAD_DATA_URL = "data/corpus.road-full.json";
  var PROPER_DATA_URL = "data/corpus.proper-full.json";
  var LANGUAGE_STORAGE_KEY = "hkStreetNames.language";
  var PAGE_TITLE_KEYS = {
    home: "appTitle",
    "road-search": "roadSearch",
    "road-visualizations": "roadVisualizations",
    "road-network": "toolNetwork",
    "road-treemap": "toolTreemap",
    "road-wordcloud": "wordCloud",
    "road-sankey": "toolSankey",
    "road-sunburst": "toolSunburst",
    "road-chord": "toolChord",
    "proper-explore": "properExplore",
    "proper-visualizations": "properVisualizations",
    "proper-overview": "properOverviewTitle",
    "proper-paths": "properPaths",
    "proper-heatmap": "toolHeatmap",
    "proper-sankey": "toolSankey",
    "proper-sunburst": "toolSunburst",
    search: "searchTitle",
    grid: "gridTitle",
    report: "reportTitle",
    ai: "aiTitle",
    codebook: "codebookTitle",
  };
  var BACK_PARENTS = {
    search: "index.html#explore",
    grid: "search.html",
    report: "index.html#project",
    ai: "index.html#project",
    codebook: "index.html#project",
    "road-search": "index.html#explore",
    "road-visualizations": "index.html#explore",
    "road-wordcloud": "road-visualizations.html",
    "road-network": "road-visualizations.html",
    "road-treemap": "road-visualizations.html",
    "road-chord": "road-visualizations.html",
    "road-sankey": "road-visualizations.html",
    "road-sunburst": "road-visualizations.html",
    "proper-explore": "index.html#explore",
    "proper-visualizations": "index.html#explore",
    "proper-overview": "proper-visualizations.html",
    "proper-paths": "proper-visualizations.html",
    "proper-heatmap": "proper-visualizations.html",
    "proper-sankey": "proper-visualizations.html",
    "proper-sunburst": "proper-visualizations.html",
  };
  var FILTER_KEYS = [
    "category",
    "human_checked",
    "naming_direction",
    "proper_name_method",
    "phonetic_basis",
    "semantic_adjustment",
    "street_type",
    "road_term_en",
    "road_term_zh",
  ];

  var state = {
    lang: "en",
    q: "",
    mode: "en",
    term: "",
    filters: {},
  };
  FILTER_KEYS.forEach(function (k) {
    state.filters[k] = [];
  });

  var roadCorpus = null;
  var properCorpus = null;

  function t(key) {
    return window.I18N.t(key);
  }

  function backHTML(extraClass) {
    var classes = "back-button" + (extraClass ? " " + extraClass : "");
    return (
      '<button class="' + classes + '" type="button" data-back aria-label="' + t("back") + '">' +
      '<span class="back-button__icon" aria-hidden="true">←</span>' +
      '<span class="back-button__label" data-i18n="back">' + t("back") + "</span>" +
      "</button>"
    );
  }

  function goBack() {
    var page = document.body ? document.body.getAttribute("data-page") : "";
    window.location.href = BACK_PARENTS[page] || "index.html";
  }

  function bindBack() {
    document.querySelectorAll("[data-back]").forEach(function (button) {
      if (button.dataset.backBound) return;
      button.dataset.backBound = "true";
      button.addEventListener("click", goBack);
    });
  }

  function bindBrandHome() {
    document.querySelectorAll("a.brand, a.viz-brand").forEach(function (link) {
      if (link.dataset.homeBound) return;
      link.dataset.homeBound = "true";
      link.addEventListener("click", function (event) {
        if (
          event.defaultPrevented ||
          event.button !== 0 ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey
        ) return;
        event.preventDefault();
        window.location.href = "index.html";
      });
    });
  }

  function ensureBackButton() {
    var header = document.querySelector("header.viz-header");
    if (!header) {
      bindBack();
      return;
    }
    if (header.querySelector("[data-back]")) {
      bindBack();
      return;
    }
    var actions = header.querySelector(".viz-header-actions");
    if (!actions) return;
    var holder = document.createElement("div");
    holder.innerHTML = backHTML("back-button--viz");
    actions.insertBefore(holder.firstChild, actions.firstChild);
    bindBack();
  }

  function readStoredLanguage() {
    try {
      return window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
    } catch (error) {
      return null;
    }
  }

  function storeLanguage(lang) {
    try {
      window.localStorage.setItem(LANGUAGE_STORAGE_KEY, lang);
    } catch (error) {
      // Language selection still works when storage is unavailable.
    }
  }

  function parseQuery() {
    var qs = window.location.search.slice(1);
    var p = new URLSearchParams(qs);
    var storedLang = readStoredLanguage();
    state.lang = p.has("lang")
      ? (p.get("lang") === "zh" ? "zh" : "en")
      : (storedLang === "zh" || storedLang === "en" ? storedLang : "en");
    storeLanguage(state.lang);
    state.q = p.get("q") || "";
    state.mode = p.get("mode") === "zh" ? "zh" : "en";
    state.term = p.get("term") || "";
    FILTER_KEYS.forEach(function (k) {
      state.filters[k] = (p.get(k) || "").split(",").filter(Boolean);
    });
  }

  function writeQuery(extra) {
    var p = new URLSearchParams();
    if (state.lang === "zh") p.set("lang", "zh");
    if (state.q) p.set("q", state.q);
    if (state.mode === "zh") p.set("mode", "zh");
    if (state.term) p.set("term", state.term);
    FILTER_KEYS.forEach(function (k) {
      if (state.filters[k].length) p.set(k, state.filters[k].join(","));
    });
    if (extra) {
      Object.keys(extra).forEach(function (k) {
        if (extra[k]) p.set(k, extra[k]);
      });
    }
    var next = window.location.pathname + (p.toString() ? "?" + p.toString() : "");
    window.history.replaceState(null, "", next);
  }

  function fetchCorpus(url) {
    return fetch(url).then(function (r) {
      if (!r.ok) throw new Error("Failed to load corpus: " + r.status);
      return r.json();
    });
  }

  function loadRoadData() {
    if (roadCorpus) return Promise.resolve(roadCorpus);
    return fetchCorpus(ROAD_DATA_URL).then(function (rows) {
      roadCorpus = rows;
      return rows;
    });
  }

  function loadProperData() {
    if (properCorpus) return Promise.resolve(properCorpus);
    return fetchCorpus(PROPER_DATA_URL).then(function (rows) {
      properCorpus = rows;
      return rows;
    });
  }

  function entryKey(row) {
    return String(row.source_text || "").trim().toLowerCase() + "\u0000" +
      String(row.target_text || "").trim().toLowerCase();
  }

  function mergeAllEntries(roadRows, properRows) {
    var properByEntry = new Map();
    properRows.forEach(function (row) {
      properByEntry.set(entryKey(row), row);
    });
    return roadRows.map(function (row) {
      var proper = properByEntry.get(entryKey(row));
      if (!proper) {
        return Object.assign({}, row, { proper_classified: false });
      }
      return Object.assign({}, row, {
        proper_classified: true,
        category: proper.category,
        human_checked: proper.human_checked,
        naming_direction: proper.naming_direction,
        proper_name_method: proper.proper_name_method,
        proper_name_method_raw: proper.proper_name_method_raw,
        proper_name_methods: proper.proper_name_methods,
        is_multi_method: proper.is_multi_method,
        phonetic_basis: proper.phonetic_basis,
        semantic_adjustment: proper.semantic_adjustment,
        coding_notes: proper.coding_notes || row.coding_notes,
      });
    });
  }

  function loadData() {
    var page = (window.location.pathname.split("/").pop() || "").toLowerCase();
    return page.indexOf("proper-") === 0 ? loadProperData() : loadRoadData();
  }

  function loadAllData() {
    return Promise.all([loadRoadData(), loadProperData()]).then(function (data) {
      return mergeAllEntries(data[0], data[1]);
    });
  }

  function filterRows(rows) {
    var q = state.q.trim().toLowerCase();
    var term = state.term.trim().toLowerCase();
    return rows.filter(function (row) {
      if (term) {
        var hay = [row.source_text, row.target_text, row.en_proper, row.zh_proper]
          .join(" ")
          .toLowerCase();
        if (hay.indexOf(term) === -1) return false;
      }
      if (q) {
        var searchable = [row.source_text, row.target_text, row.en_proper, row.zh_proper, row.coding_notes]
          .join(" ")
          .toLowerCase();
        if (searchable.indexOf(q) === -1) return false;
      }
      for (var i = 0; i < FILTER_KEYS.length; i++) {
        var k = FILTER_KEYS[i];
        var vals = state.filters[k];
        if (vals.length && vals.indexOf(String(row[k])) === -1) return false;
      }
      return true;
    });
  }

  function countBy(rows, key) {
    var map = new Map();
    rows.forEach(function (r) {
      var v = r[key];
      if (v === null || v === undefined || v === "") return;
      map.set(v, (map.get(v) || 0) + 1);
    });
    return map;
  }

  function sortedEntries(map) {
    return Array.from(map.entries()).sort(function (a, b) {
      return b[1] - a[1] || String(a[0]).localeCompare(String(b[0]));
    });
  }

  function pickTop(map, n) {
    var entries = sortedEntries(map);
    if (n === "all" || !n || n >= entries.length) return entries;
    return entries.slice(0, n);
  }

  function setFilter(key, value) {
    state.filters[key] = [value];
    writeQuery();
  }

  function headerHTML(active) {
    return (
      '<a class="brand" href="index.html">' +
      '<span class="brand-plate" aria-hidden="true">' +
      '<span class="brand-en">HK STREET NAMES</span>' +
      '<span class="brand-zh">香港道路名稱</span>' +
      "</span>" +
      '<span class="brand-sub" data-i18n="brandSub">' + t("brandSub") + "</span>" +
      "</a>" +
      (active === "home" ? "" : backHTML("")) +
      '<div class="lang-switch" id="langSwitch" role="group" aria-label="' + t("language") + '">' +
      '<button class="lang-option" type="button" data-lang="en" aria-pressed="' +
      (state.lang === "en" ? "true" : "false") +
      '">EN</button>' +
      '<button class="lang-option" type="button" data-lang="zh" aria-pressed="' +
      (state.lang === "zh" ? "true" : "false") +
      '">繁中</button>' +
      "</div>"
    );
  }

  function renderHeader(active) {
    var el = document.getElementById("siteHeader");
    if (el) el.innerHTML = headerHTML(active);
    var ft = document.getElementById("siteFooter");
    if (ft) {
      ft.innerHTML =
        '<p><span data-i18n="footSource">' + t("footSource") + '</span><span data-i18n="footPreview">' + t("footPreview") + "</span></p>";
    }
    bindLanguage();
    bindBack();
    bindBrandHome();
  }

  function bindLanguage() {
    document.querySelectorAll("[data-lang]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.lang = btn.getAttribute("data-lang");
        storeLanguage(state.lang);
        writeQuery();
        applyI18n();
        if (window.onAppRender) window.onAppRender();
      });
    });
  }

  function applyI18n() {
    document.documentElement.lang = state.lang === "zh" ? "zh-Hant" : "en";
    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      el.textContent = t(el.getAttribute("data-i18n"));
    });
    document.querySelectorAll("[data-i18n-placeholder]").forEach(function (el) {
      el.setAttribute("placeholder", t(el.getAttribute("data-i18n-placeholder")));
    });
    document.querySelectorAll(".lang-option").forEach(function (button) {
      button.setAttribute("aria-pressed", button.getAttribute("data-lang") === state.lang ? "true" : "false");
    });
    document.querySelectorAll(".lang-switch").forEach(function (group) {
      group.setAttribute("aria-label", t("language"));
    });
    document.querySelectorAll(".skip-link").forEach(function (link) {
      link.textContent = t("skipToContent");
    });
    ensureBackButton();
    bindBrandHome();
    document.querySelectorAll("[data-back]").forEach(function (button) {
      button.setAttribute("aria-label", t("back"));
    });
    var page = document.body ? document.body.getAttribute("data-page") : "";
    var titleKey = PAGE_TITLE_KEYS[page];
    if (titleKey) {
      document.title =
        page === "home"
          ? t("appTitle")
          : state.lang === "zh"
            ? t(titleKey) + " · 香港道路名稱"
            : t(titleKey) + " · HK Street Names";
    }
    if (window.onAppI18n) window.onAppI18n();
  }

  function downloadCsv(rows, filename) {
    var cols = [
      ["source_text", t("colEnglishName")],
      ["target_text", t("colChineseName")],
      ["proper_name_method", t("colCategory")],
      ["human_checked", t("colChecked")],
      ["road_term_en", t("colRoadTermEn")],
      ["road_term_zh", t("colRoadTermZh")],
    ];
    var lines = [cols.map(function (c) { return c[1]; }).join(",")];
    rows.forEach(function (r) {
      lines.push(
        cols
          .map(function (c) {
            var v = r[c[0]] === null || r[c[0]] === undefined ? "" : String(r[c[0]]);
            return '"' + v.replace(/"/g, '""') + '"';
          })
          .join(",")
      );
    });
    var blob = new Blob(["\ufeff" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  window.App = {
    state: state,
    FILTER_KEYS: FILTER_KEYS,
    t: t,
    parseQuery: parseQuery,
    writeQuery: writeQuery,
    loadData: loadData,
    loadAllData: loadAllData,
    filterRows: filterRows,
    countBy: countBy,
    sortedEntries: sortedEntries,
    pickTop: pickTop,
    setFilter: setFilter,
    renderHeader: renderHeader,
    applyI18n: applyI18n,
    bindLanguageSwitches: bindLanguage,
    downloadCsv: downloadCsv,
  };
})();
