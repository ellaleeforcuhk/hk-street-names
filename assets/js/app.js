(function () {
  "use strict";

  var DATA_URL = "data/corpus.preview.json";
  var CODEBOOK_URL = "data/codebook.json";

  var corpus = [];
  var codebook = [];

  var FILTER_KEYS = [
    "naming_direction",
    "proper_name_method",
    "phonetic_basis",
    "semantic_adjustment",
    "street_type",
    "road_term_en",
    "road_term_zh",
    "human_checked",
  ];

  var FILTER_LABELS = {
    naming_direction: "Naming direction",
    proper_name_method: "Category · proper-name strategy",
    phonetic_basis: "Phonetic basis",
    semantic_adjustment: "Semantic adjustment",
    street_type: "Street class",
    road_term_en: "Road term (English)",
    road_term_zh: "Road term (Chinese)",
    human_checked: "Human checked",
  };

  var state = {
    q: "",
    term: "",
    lang: "en",
    filters: {},
  };
  FILTER_KEYS.forEach(function (k) {
    state.filters[k] = [];
  });

  var controls = {
    roadHeatTopN: "all",
    roadChordTopN: "all",
    properHeatTopN: "all",
    sankeyMin: 1,
    networkTopN: 60,
    networkMinWeight: 1,
    networkKeyword: "",
  };

  var tableSort = { key: "record_id", dir: 1 };

  var I18N = {
    en: {
      brandSub: "Bilingual corpus explorer",
      navHome: "Home",
      navExplorer: "Explorer",
      navReport: "Report",
      navCodebook: "Codebook",
      navAI: "AI use",
      heroKicker: "A bilingual reading of Hong Kong's streets",
      heroLede:
        "Search 100 sampled street-name pairs and trace how road terms map across English and Chinese, and how proper names are transliterated, translated, or substituted.",
      searchLabel: "Search names or notes",
      searchPlaceholder: "Search names or notes",
      searchButton: "Search",
      clearSearch: "Clear",
      filtersTitle: "Filters",
      resetFilters: "Reset",
      roadTermsTitle: "Road terms · 道路通名",
      roadTermsIntro:
        "The generic part of a street name: Street, Road, Lane and their Chinese counterparts.",
      roadHeatmapName: "Correspondence heatmap",
      roadHeatmapCaption:
        "Which English road terms most often pair with which Chinese terms?",
      roadTreemapName: "Hierarchy by road class",
      roadTreemapCaption:
        "How do Chinese road terms distribute across street classes?",
      roadChordName: "Term correspondence chord",
      roadChordCaption:
        "Is the English–Chinese road-term mapping one-to-one or many-to-many?",
      properNamesTitle: "Proper names · 專名",
      properNamesIntro:
        "The distinctive part of a street name, classified by translation strategy.",
      properSankeyName: "Strategy flow",
      properSankeyCaption:
        "Which naming direction produces which proper-name strategy?",
      properHeatmapName: "Strategy × phonetic basis",
      properHeatmapCaption:
        "Which phonetic basis does each proper-name strategy rely on?",
      properNetworkName: "Proper-name network",
      properNetworkCaption:
        "Which English and Chinese proper names appear together?",
      tableTitle: "Data table",
      exportCsv: "Export CSV",
      reportTitle: "Learning report",
      codebookTitle: "Codebook",
      codebookIntro:
        "Definitions, allowed values, and decision rules for every field and category.",
      codebookField: "Field / category",
      codebookAllowed: "Allowed values",
      codebookDefinition: "Definition",
      codebookRule: "Decision rule and examples",
      aiTitle: "AI use declaration",
      homeKicker: "Hong Kong street names, read bilingually",
      homeLede:
        "A small, linked corpus explorer that separates the generic road term from the proper name, and shows how both are translated across English and Traditional Chinese.",
      statEntries: "preview entries",
      statVisualizations: "linked visualizations",
      statLanguages: "bilingual interface",
      homeToolExplorerTitle: "Corpus explorer",
      homeToolExplorerDesc:
        "Search, filter, and compare the street-name pairs across six linked views.",
      homeToolExplorerCta: "Launch tool",
      homeToolReportTitle: "Learning report",
      homeToolReportDesc:
        "Origin, method, analysis, and reflection in eight sections.",
      homeToolReportCta: "Read report",
      homeToolCodebookTitle: "Codebook",
      homeToolCodebookDesc:
        "Definitions and decision rules for every field and category.",
      homeToolCodebookCta: "View codebook",
      homeToolAITitle: "AI use declaration",
      homeToolAIDesc:
        "What AI did, what was checked by hand, and what it got wrong.",
      homeToolAICta: "Read declaration",
      footSource: "Source: Lands Department Road Centreline, collected 2026-11-25.",
      footPreview: "Preview sample: 100 of 4,557 entries, seed 2026.",
      matches: "entries match",
      topTerms: "Top terms",
      all: "All",
      minFlow: "Min flow",
      topNodes: "Top nodes",
      minWeight: "Min weight",
      keyword: "Keyword",
      nodeMode: "Nodes",
      noData: "No entries match the current selection.",
      filterLabel_naming_direction: "Naming direction",
      filterLabel_proper_name_method: "Category · proper-name strategy",
      filterLabel_phonetic_basis: "Phonetic basis",
      filterLabel_semantic_adjustment: "Semantic adjustment",
      filterLabel_street_type: "Street class",
      filterLabel_road_term_en: "Road term (English)",
      filterLabel_road_term_zh: "Road term (Chinese)",
      filterLabel_human_checked: "Human checked",
      col_record_id: "Record",
      col_source_text: "English name",
      col_target_text: "Chinese name",
      col_proper_name_method: "Category",
      col_human_checked: "Checked",
      col_road_term_en: "Road term EN",
      col_road_term_zh: "Road term ZH",
      col_source: "Source",
    },
    zh: {
      brandSub: "雙語語料探索器",
      navHome: "首頁",
      navExplorer: "探索器",
      navReport: "報告",
      navCodebook: "編碼簿",
      navAI: "AI 使用",
      heroKicker: "雙語閱讀香港街道",
      heroLede:
        "搜尋 100 筆抽樣街道名稱配對，追蹤道路通名如何在中英之間對應，以及專名如何被音譯、意譯或替代。",
      searchLabel: "搜尋名稱或備註",
      searchPlaceholder: "搜尋名稱或備註",
      searchButton: "搜尋",
      clearSearch: "清除",
      filtersTitle: "篩選器",
      resetFilters: "重設",
      roadTermsTitle: "Road terms · 道路通名",
      roadTermsIntro: "街道名稱的通名部分：Street、Road、Lane 及其中文對應。",
      roadHeatmapName: "通名對應熱力圖",
      roadHeatmapCaption: "哪些英文道路通名最常配對哪些中文通名？",
      roadTreemapName: "道路等級階層圖",
      roadTreemapCaption: "中文道路通名如何分布在不同道路等級？",
      roadChordName: "通名對應弦圖",
      roadChordCaption: "中英道路通名的對應是一對一還是多對多？",
      properNamesTitle: "Proper names · 專名",
      properNamesIntro: "街道名稱的專名部分，依翻譯策略分類。",
      properSankeyName: "專名策略流向圖",
      properSankeyCaption: "哪個命名方向產生哪類專名處理策略？",
      properHeatmapName: "策略 × 音譯依據熱力圖",
      properHeatmapCaption: "不同專名策略依賴哪種語音依據？",
      properNetworkName: "專名網絡圖",
      properNetworkCaption: "哪些中英專名在語料中彼此對應？",
      tableTitle: "資料表",
      exportCsv: "匯出 CSV",
      reportTitle: "學習報告",
      codebookTitle: "編碼簿",
      codebookIntro: "每個欄位與類別的定義、容許值與判斷規則。",
      codebookField: "欄位／類別",
      codebookAllowed: "容許值",
      codebookDefinition: "定義",
      codebookRule: "判斷規則與例子",
      aiTitle: "AI 使用聲明",
      homeKicker: "雙語閱讀香港街道名稱",
      homeLede:
        "一個互相連動的小型語料探索器，把道路通名與專名分開，呈現它們在英文與繁體中文之間的對應方式。",
      statEntries: "預覽筆數",
      statVisualizations: "連動視覺化",
      statLanguages: "雙語介面",
      homeToolExplorerTitle: "語料探索器",
      homeToolExplorerDesc:
        "搜尋、篩選並比較街道名稱配對，透過六種連動視角。",
      homeToolExplorerCta: "啟動工具",
      homeToolReportTitle: "學習報告",
      homeToolReportDesc:
        "起源、方法、分析與反思，共八節。",
      homeToolReportCta: "閱讀報告",
      homeToolCodebookTitle: "編碼簿",
      homeToolCodebookDesc:
        "每個欄位與類別的定義和判斷規則。",
      homeToolCodebookCta: "查看編碼簿",
      homeToolAITitle: "AI 使用聲明",
      homeToolAIDesc:
        "AI 做了什麼、哪些經人工核對，以及 AI 哪裡出錯。",
      homeToolAICta: "閱讀聲明",
      footSource: "資料來源：地政總署道路中心線，收集於 2026-11-25。",
      footPreview: "預覽樣本：4,557 筆中的 100 筆，seed 2026。",
      matches: "筆符合",
      topTerms: "顯示筆數",
      all: "全部",
      minFlow: "最小流量",
      topNodes: "節點數",
      minWeight: "最小權重",
      keyword: "關鍵字",
      nodeMode: "節點",
      noData: "目前篩選沒有符合的資料。",
      filterLabel_naming_direction: "命名方向",
      filterLabel_proper_name_method: "類別 · 專名策略",
      filterLabel_phonetic_basis: "音譯依據",
      filterLabel_semantic_adjustment: "語意調整",
      filterLabel_street_type: "道路等級",
      filterLabel_road_term_en: "道路通名（英文）",
      filterLabel_road_term_zh: "道路通名（中文）",
      filterLabel_human_checked: "人工核對",
      col_record_id: "記錄編號",
      col_source_text: "英文名稱",
      col_target_text: "中文名稱",
      col_proper_name_method: "類別",
      col_human_checked: "核對",
      col_road_term_en: "通名（英）",
      col_road_term_zh: "通名（中）",
      col_source: "來源",
    },
  };

  var REPORT = {
    en: [
      ["Origin", "I walk past Hong Kong street signs every day, where one road often carries two names that agree on direction but not on meaning. I wanted to see the system behind those pairings."],
      ["Background", "Hong Kong street names record a history of Cantonese pronunciation, colonial administration, and later bilingual policy. Official road-centreline data makes this visible as a large, traceable set of pairs."],
      ["Gap", "Lists of street names are easy to find, but they rarely separate the generic road term from the proper name, so the two different translation problems are mixed together."],
      ["Questions", "How do English and Chinese road terms correspond, and which proper-name strategies—phonetic, semantic, hybrid, or substitution—produce the names we see?"],
      ["Method", "I sampled 100 pairs from 4,557 street-name records with a fixed seed, then classified each pair using a codebook that separates road terms from proper names."],
      ["Analysis", "The road-term charts show that English Street and Road fan out across several Chinese terms, while the proper-name charts show phonetic transcription as the dominant strategy, with semantic and hybrid strategies concentrated in specific directions."],
      ["Conclusion", "Street names are not one translation problem but two: a fairly stable mapping for generic terms, and a more varied set of choices for proper names."],
      ["Reflection", "Directing an AI to build the explorer was fast, but checking chart totals against the table and keeping rare categories visible took the most care. A full run with all 4,557 entries will give the strongest version of these patterns."],
    ],
    zh: [
      ["起源", "我每天經過的香港路牌常以兩種文字並列，同一條路的中英文往往方向一致、意義卻不完全對應。我想找出這些配對背後的規律。"],
      ["背景", "香港街道名稱記錄了粵語發音、殖民行政與雙語政策的歷史；官方道路中心線資料讓這些配對成為可追溯的大量語料。"],
      ["缺口", "現成的街道名單很少把「道路通名」與「專名」分開，因此兩種不同的翻譯問題常被混在一起。"],
      ["問題", "中英道路通名如何對應？專名又依賴音譯、意譯、混合還是替代等哪些策略？"],
      ["方法", "我用固定 seed 從 4,557 筆街道名稱中抽樣 100 筆，並依編碼簿把道路通名與專名分開分類。"],
      ["分析", "通名圖表顯示英文 Street、Road 會對應多個中文通名；專名圖表則顯示音譯是主導策略，意譯與混合策略集中在特定命名方向。"],
      ["結論", "街道名稱其實是兩個問題：通名對應較穩定，專名則呈現更多元的策略選擇。"],
      ["反思", "指揮 AI 建站很快，但核對圖表總數、讓罕見類別仍可被看見，才是最花心思的地方；改用全部 4,557 筆後，這些規律會更完整。"],
    ],
  };

  var AI_TEXT = {
    en: [
      ["Tools and model", "Built with Codex (GPT-5) in the Codex desktop app. D3 v7 renders the visualizations; the site is static HTML, CSS, and JavaScript."],
      ["What I asked AI to do", "Sample the workbook, export JSON, write the page structure and styles, and build the six linked visualizations plus the table."],
      ["What I did myself", "Chose the research question, wrote the codebook rules, verified the 100-entry sample, and checked that chart totals match the table."],
      ["Prompts that worked", "\"Separate road terms from proper names, and give each axis three interactive visualizations.\" and \"Make every chart respond to the same filters and share the state in the URL.\""],
      ["Where AI went wrong", "An early chart showed a category that had zero entries in the sample, which looked like a data error; I noticed by comparing the chart with the table and fixed the empty-state handling."],
    ],
    zh: [
      ["工具與模型", "以 Codex（GPT-5）在 Codex 桌面應用程式中建置；圖表由 D3 v7 繪製，網站為純 HTML、CSS 與 JavaScript。"],
      ["我請 AI 做什麼", "抽樣工作簿、匯出 JSON、撰寫頁面結構與樣式，並建置六張連動視覺化與資料表格。"],
      ["我自己做了什麼", "訂定研究問題、撰寫編碼簿規則、核對 100 筆樣本，並檢查圖表總數是否與表格一致。"],
      ["有效的提示", "「把道路通名和專名分開，各給三種互動視覺化。」以及「讓所有圖表回應同一組篩選，並把狀態寫進 URL。」"],
      ["AI 出錯的地方", "早期圖表顯示了樣本中其實為零的類別，看起來像資料錯誤；我比對圖表與表格後發現，並修正了空狀態的處理。"],
    ],
  };

  function t(key) {
    var dict = I18N[state.lang] || I18N.en;
    return dict[key] || I18N.en[key] || key;
  }

  function queryParams() {
    var hash = window.location.hash || "";
    var qIndex = hash.indexOf("?");
    if (qIndex !== -1) return new URLSearchParams(hash.slice(qIndex + 1));
    return new URLSearchParams(window.location.search);
  }

  function readState() {
    var p = queryParams();
    state.q = p.get("q") || "";
    state.term = p.get("term") || "";
    var lang = p.get("lang");
    if (lang === "zh" || lang === "en") state.lang = lang;
    FILTER_KEYS.forEach(function (k) {
      var raw = p.get(k) || "";
      state.filters[k] = raw ? raw.split(",") : [];
    });
    var sortKey = p.get("sort");
    if (sortKey) tableSort.key = sortKey;
    tableSort.dir = (p.get("dir") || "1") === "1" ? 1 : -1;
  }

  function writeState() {
    var p = new URLSearchParams();
    if (state.q) p.set("q", state.q);
    if (state.term) p.set("term", state.term);
    if (state.lang !== "en") p.set("lang", state.lang);
    FILTER_KEYS.forEach(function (k) {
      if (state.filters[k].length) p.set(k, state.filters[k].join(","));
    });
    if (tableSort.key !== "record_id") p.set("sort", tableSort.key);
    if (tableSort.dir !== 1) p.set("dir", "-1");
    var hash = (window.location.hash || "#home").split("?")[0];
    var next = window.location.pathname + hash + (p.toString() ? "?" + p.toString() : "");
    window.history.replaceState(null, "", next);
  }

  function setFilter(key, values) {
    state.filters[key] = Array.isArray(values) ? values.slice() : [values];
    writeState();
    render();
  }

  function resetFilters() {
    state.q = "";
    state.term = "";
    FILTER_KEYS.forEach(function (k) {
      state.filters[k] = [];
    });
    document.getElementById("searchInput").value = "";
    writeState();
    render();
  }

  function applyI18n() {
    document.documentElement.lang = state.lang === "zh" ? "zh-Hant" : "en";
    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      el.textContent = t(el.getAttribute("data-i18n"));
    });
    document.querySelectorAll("[data-i18n-placeholder]").forEach(function (el) {
      el.setAttribute("placeholder", t(el.getAttribute("data-i18n-placeholder")));
    });
    document.getElementById("langToggle").setAttribute("aria-pressed", state.lang === "zh" ? "true" : "false");
    document.getElementById("langToggle").textContent = state.lang === "zh" ? "EN" : "繁";
    renderFilterLabels();
    renderReport();
    renderCodebook();
    renderAI();
    renderTableCount();
    renderControlLabels();
  }

  function renderControlLabels() {
    document.querySelectorAll("[data-label-key]").forEach(function (el) {
      el.textContent = t(el.getAttribute("data-label-key"));
    });
    document.querySelectorAll(".chart-controls select").forEach(function (sel) {
      Array.from(sel.options).forEach(function (opt) {
        if (opt.value === "all") opt.textContent = t("all");
      });
    });
  }

  function filteredRows() {
    var q = state.q.trim().toLowerCase();
    var term = state.term.trim().toLowerCase();
    return corpus.filter(function (row) {
      if (term) {
        var hit =
          (row.en_proper_norm || "").toLowerCase() === term ||
          (row.zh_proper || "").toLowerCase() === term ||
          (row.source_text || "").toLowerCase() === term ||
          (row.target_text || "").toLowerCase() === term ||
          (row.source_text || "").toLowerCase().indexOf(term) !== -1 ||
          (row.target_text || "").toLowerCase().indexOf(term) !== -1;
        if (!hit) return false;
      }
      if (q) {
        var hay = [
          row.source_text,
          row.target_text,
          row.coding_notes,
          row.en_proper,
          row.zh_proper,
          row.source,
        ]
          .join(" ")
          .toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      for (var i = 0; i < FILTER_KEYS.length; i++) {
        var k = FILTER_KEYS[i];
        var vals = state.filters[k];
        if (vals.length && vals.indexOf(String(row[k])) === -1) return false;
      }
      return true;
    });
  }

  function render() {
    var rows = filteredRows();
    renderCharts(rows);
    renderTable(rows);
    renderTableCount();
  }

  function renderCharts(rows) {
    renderHeatmap(document.getElementById("roadHeatmap"), rows, "road_term_en", "road_term_zh", controls.roadHeatTopN, "road");
    renderHeatmap(document.getElementById("properHeatmap"), rows, "proper_name_method", "phonetic_basis", controls.properHeatTopN, "proper");
    renderTreemap(document.getElementById("roadTreemap"), rows);
    renderChord(document.getElementById("roadChord"), rows, controls.roadChordTopN);
    renderSankey(document.getElementById("properSankey"), rows, controls.sankeyMin);
    renderNetwork(document.getElementById("properNetwork"), rows, controls.networkTopN, controls.networkMinWeight, controls.networkKeyword);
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
      return b[1] - a[1] || a[0].localeCompare(b[0]);
    });
  }

  function pickTop(map, n) {
    var entries = sortedEntries(map);
    if (n === "all" || n >= entries.length) return entries;
    return entries.slice(0, n);
  }

  function clearChart(el) {
    d3.select(el).selectAll("*").remove();
    d3.select(el).selectAll("svg").remove();
  }

  function cellTitle(xLabel, yLabel, count) {
    return xLabel + " × " + yLabel + ": " + count;
  }

  function renderHeatmap(el, rows, xKey, yKey, topN, mode) {
    clearChart(el);
    var xMap = pickTop(countBy(rows, xKey), topN);
    var yMap = pickTop(countBy(rows, yKey), topN);
    if (!xMap.length || !yMap.length) {
      d3.select(el).append("p").attr("class", "empty-note").text(t("noData"));
      return;
    }
    var xVals = xMap.map(function (d) { return d[0]; });
    var yVals = yMap.map(function (d) { return d[0]; });

    var width = Math.max(280, el.clientWidth || 420);
    var margin = { top: 12, right: 14, bottom: 64, left: 110 };
    var cellW = Math.max(24, (width - margin.left - margin.right) / Math.max(xVals.length, 1));
    var cellH = 26;
    var height = margin.top + margin.bottom + yVals.length * cellH;

    var svg = d3
      .select(el)
      .append("svg")
      .attr("viewBox", "0 0 " + width + " " + height)
      .attr("role", "img");

    var g = svg.append("g").attr("transform", "translate(" + margin.left + "," + margin.top + ")");
    var x = d3.scaleBand().domain(xVals).range([0, width - margin.left - margin.right]).padding(0.05);
    var y = d3.scaleBand().domain(yVals).range([0, yVals.length * cellH]).padding(0.05);

    var max = 0;
    var counts = [];
    yVals.forEach(function (yv, yi) {
      xVals.forEach(function (xv, xi) {
        var c = rows.filter(function (r) { return r[xKey] === xv && r[yKey] === yv; }).length;
        counts.push({ x: xi, y: yi, xv: xv, yv: yv, c: c });
        if (c > max) max = c;
      });
    });

    var accent = mode === "proper" ? d3.interpolateReds : d3.interpolateGreens;
    var color = d3.scaleSequential(accent).domain([0, Math.max(1, max)]);

    g.append("g").selectAll("rect").data(counts).join("rect")
      .attr("x", function (d) { return x(d.xv); })
      .attr("y", function (d) { return y(d.yv); })
      .attr("width", x.bandwidth())
      .attr("height", y.bandwidth())
      .attr("fill", function (d) { return d.c ? color(d.c) : "#f0eee7"; })
      .attr("stroke", "#d9d7cf")
      .on("click", function (event, d) {
        var patch = {};
        patch[xKey] = [d.xv];
        patch[yKey] = [d.yv];
        FILTER_KEYS.forEach(function (k) {
          if (patch[k]) state.filters[k] = patch[k];
        });
        writeState();
        render();
      })
      .append("title")
      .text(function (d) { return cellTitle(d.xv, d.yv, d.c); });

    g.append("g").selectAll("text").data(xVals).join("text")
      .attr("x", function (d) { return x(d) + x.bandwidth() / 2; })
      .attr("y", yVals.length * cellH + 8)
      .attr("text-anchor", "end")
      .attr("transform", function (d) { return "rotate(-35 " + (x(d) + x.bandwidth() / 2) + "," + (yVals.length * cellH + 8) + ")"; })
      .attr("font-size", 10)
      .text(function (d) { return d; });

    g.append("g").selectAll("text").data(yVals).join("text")
      .attr("x", -6)
      .attr("y", function (d) { return y(d) + y.bandwidth() / 2 + 3; })
      .attr("text-anchor", "end")
      .attr("font-size", 11)
      .text(function (d) { return d; });
  }

  function renderTreemap(el, rows) {
    clearChart(el);
    var groups = d3.rollup(
      rows,
      function (v) { return v.length; },
      function (r) { return r.street_type; },
      function (r) { return r.road_term_zh; }
    );
    var children = Array.from(groups, function (entry) {
      return {
        name: entry[0],
        children: Array.from(entry[1], function (sub) {
          return { name: sub[0], value: sub[1], parent: entry[0] };
        }),
      };
    });

    if (!children.length) {
      d3.select(el).append("p").attr("class", "empty-note").text(t("noData"));
      return;
    }

    var width = Math.max(280, el.clientWidth || 420);
    var height = 320;
    var root = d3
      .hierarchy({ name: "root", children: children })
      .sum(function (d) { return d.value || 0; })
      .sort(function (a, b) { return (b.value || 0) - (a.value || 0); });

    d3.treemap().size([width, height]).paddingInner(2).paddingOuter(3).paddingTop(20)(root);

    var svg = d3.select(el).append("svg").attr("viewBox", "0 0 " + width + " " + height).attr("role", "img");
    var color = d3.scaleOrdinal(d3.schemeTableau10).domain(children.map(function (d) { return d.name; }));

    var parentG = svg.append("g").selectAll("g").data(root.children).join("g");
    parentG.each(function (d) {
      d3.select(this)
        .append("text")
        .attr("x", d.x0 + 4)
        .attr("y", d.y0 + 14)
        .attr("font-size", 11)
        .attr("font-weight", 600)
        .attr("fill", "#fff")
        .text(d.data.name);
    });

    var leaf = svg.append("g")
      .selectAll("g")
      .data(root.leaves())
      .join("g")
      .attr("transform", function (d) { return "translate(" + d.x0 + "," + d.y0 + ")"; });

    leaf.append("rect")
      .attr("width", function (d) { return Math.max(0, d.x1 - d.x0); })
      .attr("height", function (d) { return Math.max(0, d.y1 - d.y0); })
      .attr("fill", function (d) { return color(d.data.parent); })
      .attr("fill-opacity", 0.78)
      .attr("stroke", "#f4f2ec")
      .on("click", function (event, d) {
        state.filters.street_type = [d.data.parent];
        state.filters.road_term_zh = [d.data.name];
        writeState();
        render();
      })
      .append("title")
      .text(function (d) { return d.data.parent + " · " + d.data.name + ": " + d.value; });

    leaf.append("text")
      .attr("x", 4)
      .attr("y", 14)
      .attr("font-size", 11)
      .attr("fill", "#fff")
      .text(function (d) {
        return d.x1 - d.x0 > 44 ? d.data.name + " (" + d.value + ")" : "";
      });
  }

  function renderChord(el, rows, topN) {
    clearChart(el);
    var en = pickTop(countBy(rows, "road_term_en"), topN);
    var zh = pickTop(countBy(rows, "road_term_zh"), topN);
    var enVals = en.map(function (d) { return d[0]; });
    var zhVals = zh.map(function (d) { return d[0]; });
    var names = enVals.concat(zhVals);

    if (!names.length) {
      d3.select(el).append("p").attr("class", "empty-note").text(t("noData"));
      return;
    }

    var matrix = names.map(function () { return names.map(function () { return 0; }); });
    rows.forEach(function (r) {
      var i = enVals.indexOf(r.road_term_en);
      var j = zhVals.indexOf(r.road_term_zh);
      if (i !== -1 && j !== -1) {
        matrix[i][enVals.length + j] += 1;
        matrix[enVals.length + j][i] += 1;
      }
    });

    var width = Math.max(280, el.clientWidth || 560);
    var height = Math.min(520, Math.max(340, width * 0.72));
    var radius = Math.min(width, height) / 2 - 60;

    var svg = d3.select(el).append("svg")
      .attr("viewBox", "0 0 " + width + " " + height)
      .attr("role", "img");
    var g = svg.append("g").attr("transform", "translate(" + width / 2 + "," + height / 2 + ")");

    var chord = d3.chord().padAngle(0.03);
    var ribbons = chord(matrix);
    var arc = d3.arc().innerRadius(radius - 14).outerRadius(radius);
    var ribbon = d3.ribbon().radius(radius - 14);
    var color = d3.scaleOrdinal(d3.schemeTableau10).domain(names);

    g.append("g").selectAll("path").data(ribbons).join("path")
      .attr("d", ribbon)
      .attr("fill", function (d) { return color(names[d.source.index]); })
      .attr("fill-opacity", 0.55)
      .attr("stroke", "#f4f2ec")
      .on("click", function (event, d) {
        var src = names[d.source.index];
        var dst = names[d.target.index];
        if (enVals.indexOf(src) !== -1) {
          state.filters.road_term_en = [src];
          state.filters.road_term_zh = [dst];
        } else {
          state.filters.road_term_zh = [src];
          state.filters.road_term_en = [dst];
        }
        writeState();
        render();
      })
      .append("title")
      .text(function (d) {
        return names[d.source.index] + " ↔ " + names[d.target.index] + ": " + d.source.value;
      });

    var group = g.append("g").selectAll("g").data(ribbons.groups).join("g");
    group.append("path")
      .attr("d", arc)
      .attr("fill", function (d) { return color(names[d.index]); })
      .attr("stroke", "#fff")
      .on("click", function (event, d) {
        var name = names[d.index];
        if (enVals.indexOf(name) !== -1) state.filters.road_term_en = [name];
        else state.filters.road_term_zh = [name];
        writeState();
        render();
      })
      .append("title")
      .text(function (d) { return names[d.index] + ": " + d.value; });

    group.append("text")
      .each(function (d) { d.angle = (d.startAngle + d.endAngle) / 2; })
      .attr("dy", "0.35em")
      .attr("transform", function (d) {
        return "rotate(" + (d.angle * 180 / Math.PI - 90) + ") translate(" + (radius + 8) + ",0)" +
          (d.angle > Math.PI ? " rotate(180)" : "");
      })
      .attr("text-anchor", function (d) { return d.angle > Math.PI ? "end" : null; })
      .attr("font-size", 10)
      .text(function (d) { return names[d.index]; });
  }

  function renderSankey(el, rows, minFlow) {
    clearChart(el);
    var links = [];
    rows.forEach(function (r) {
      if (!r.naming_direction || !r.proper_name_method) return;
      links.push([r.naming_direction, r.proper_name_method]);
    });
    var agg = d3.rollup(
      links,
      function (v) { return v.length; },
      function (d) { return d[0]; },
      function (d) { return d[1]; }
    );
    var leftMap = countBy(rows, "naming_direction");
    var rightMap = countBy(rows, "proper_name_method");
    var left = sortedEntries(leftMap);
    var right = sortedEntries(rightMap);

    if (!left.length || !right.length) {
      d3.select(el).append("p").attr("class", "empty-note").text(t("noData"));
      return;
    }

    var width = Math.max(280, el.clientWidth || 420);
    var height = Math.max(220, Math.max(left.length, right.length) * 52 + 40);
    var nodeW = 16;
    var leftX = 8;
    var rightX = width - nodeW - 8;

    var svg = d3.select(el).append("svg").attr("viewBox", "0 0 " + width + " " + height).attr("role", "img");

    function layout(nodes) {
      var total = d3.sum(nodes, function (d) { return d[1]; }) || 1;
      var gap = 8;
      var usable = height - 24 - gap * (nodes.length - 1);
      var y = 12;
      return nodes.map(function (d) {
        var h = Math.max(12, (d[1] / total) * usable);
        var pos = { name: d[0], count: d[1], y: y, h: h };
        y += h + gap;
        return pos;
      });
    }

    var leftNodes = layout(left);
    var rightNodes = layout(right);
    var leftPos = Object.fromEntries(leftNodes.map(function (d) { return [d.name, d]; }));
    var rightPos = Object.fromEntries(rightNodes.map(function (d) { return [d.name, d]; }));

    var color = d3.scaleOrdinal(d3.schemeTableau10).domain(left.concat(right).map(function (d) { return d[0]; }));

    var linkData = [];
    agg.forEach(function (inner, lname) {
      inner.forEach(function (count, rname) {
        if (count < minFlow) return;
        linkData.push({ l: lname, r: rname, count: count });
      });
    });

    var linkG = svg.append("g");
    linkG.selectAll("path").data(linkData).join("path")
      .attr("fill", "none")
      .attr("stroke", function (d) { return color(d.l); })
      .attr("stroke-opacity", 0.45)
      .attr("stroke-width", function (d) { return Math.max(2, Math.min(28, d.count * 2)); })
      .attr("d", function (d) {
        var l = leftPos[d.l];
        var r = rightPos[d.r];
        var y1 = l.y + l.h / 2;
        var y2 = r.y + r.h / 2;
        var m1 = leftX + nodeW + (rightX - leftX - nodeW) * 0.35;
        var m2 = leftX + nodeW + (rightX - leftX - nodeW) * 0.65;
        return "M" + (leftX + nodeW) + "," + y1 +
          " C" + m1 + "," + y1 + " " + m2 + "," + y2 + " " + (rightX) + "," + y2;
      })
      .on("click", function (event, d) {
        state.filters.naming_direction = [d.l];
        state.filters.proper_name_method = [d.r];
        writeState();
        render();
      })
      .append("title")
      .text(function (d) { return d.l + " → " + d.r + ": " + d.count; });

    function drawNodes(nodes, x, key) {
      var g = svg.append("g");
      g.selectAll("rect").data(nodes).join("rect")
        .attr("x", x)
        .attr("y", function (d) { return d.y; })
        .attr("width", nodeW)
        .attr("height", function (d) { return d.h; })
        .attr("fill", function (d) { return color(d.name); })
        .attr("stroke", "#fff")
        .on("click", function (event, d) {
          state.filters[key] = [d.name];
          writeState();
          render();
        })
        .append("title")
        .text(function (d) { return d.name + ": " + d.count; });

      g.selectAll("text").data(nodes).join("text")
        .attr("x", x === leftX ? x - 6 : x + nodeW + 6)
        .attr("y", function (d) { return d.y + d.h / 2 + 3; })
        .attr("text-anchor", x === leftX ? "end" : "start")
        .attr("font-size", 11)
        .text(function (d) { return d.name; });
    }

    drawNodes(leftNodes, leftX, "naming_direction");
    drawNodes(rightNodes, rightX, "proper_name_method");
  }

  function renderNetwork(el, rows, topN, minWeight, keyword) {
    clearChart(el);
    var pairs = new Map();
    rows.forEach(function (r) {
      if (!r.en_proper_norm || !r.zh_proper) return;
      var key = r.en_proper_norm + "||" + r.zh_proper;
      pairs.set(key, (pairs.get(key) || 0) + 1);
    });

    var links = [];
    var degree = new Map();
    pairs.forEach(function (w, key) {
      if (w < minWeight) return;
      var parts = key.split("||");
      links.push({ source: parts[0], target: parts[1], weight: w });
      degree.set(parts[0], (degree.get(parts[0]) || 0) + w);
      degree.set(parts[1], (degree.get(parts[1]) || 0) + w);
    });

    var nodeSet = Array.from(degree.keys());
    if (keyword) {
      nodeSet = nodeSet.filter(function (n) { return n.toLowerCase().indexOf(keyword.toLowerCase()) !== -1; });
    }
    var sortedNodes = nodeSet.sort(function (a, b) { return degree.get(b) - degree.get(a); });
    var topNodes = topN === "all" ? sortedNodes : sortedNodes.slice(0, topN);
    var topSet = new Set(topNodes);
    links = links.filter(function (l) { return topSet.has(l.source) && topSet.has(l.target); });

    if (!topNodes.length) {
      d3.select(el).append("p").attr("class", "empty-note").text(t("noData"));
      return;
    }

    var nodes = topNodes.map(function (name, i) {
      return { id: name, group: /^[\u3400-\u9fff]/.test(name) ? "zh" : "en", degree: degree.get(name), x: 0, y: 0 };
    });
    var linkObjs = links.map(function (l) { return { source: l.source, target: l.target, weight: l.weight }; });

    var width = Math.max(320, el.clientWidth || 560);
    var height = 460;
    var svg = d3.select(el).append("svg")
      .attr("viewBox", "0 0 " + width + " " + height)
      .attr("role", "img");
    var zoomG = svg.append("g");
    svg.call(d3.zoom().scaleExtent([0.5, 4]).on("zoom", function (event) {
      zoomG.attr("transform", event.transform);
    }));

    var rScale = d3.scaleSqrt().domain([0, d3.max(nodes, function (d) { return d.degree; }) || 1]).range([4, 16]);
    var color = function (d) { return d.group === "en" ? "#146b46" : "#c73e3a"; };

    var sim = d3.forceSimulation(nodes)
      .force("link", d3.forceLink(linkObjs).id(function (d) { return d.id; }).distance(60).strength(0.5))
      .force("charge", d3.forceManyBody().strength(-160))
      .force("center", d3.forceCenter(width / 2, height / 2))
      .force("collide", d3.forceCollide().radius(function (d) { return rScale(d.degree) + 3; }));

    var link = zoomG.append("g").selectAll("line").data(linkObjs).join("line")
      .attr("stroke", "#9aa39d")
      .attr("stroke-opacity", 0.5)
      .attr("stroke-width", function (d) { return Math.max(0.6, Math.min(5, d.weight)); });

    var node = zoomG.append("g").selectAll("g").data(nodes).join("g").call(
      d3.drag()
        .on("start", function (event, d) {
          if (!event.active) sim.alphaTarget(0.3).restart();
          d.fx = d.x;
          d.fy = d.y;
        })
        .on("drag", function (event, d) {
          d.fx = event.x;
          d.fy = event.y;
        })
        .on("end", function (event, d) {
          if (!event.active) sim.alphaTarget(0);
          d.fx = null;
          d.fy = null;
        })
    );

    node.append("circle")
      .attr("r", function (d) { return rScale(d.degree); })
      .attr("fill", color)
      .attr("fill-opacity", 0.86)
      .attr("stroke", "#fff")
      .attr("stroke-width", 1.2)
      .on("click", function (event, d) {
        state.term = d.id;
        writeState();
        render();
      })
      .append("title")
      .text(function (d) { return d.id + " · degree " + d.degree; });

    node.append("text")
      .attr("x", function (d) { return rScale(d.degree) + 5; })
      .attr("dy", "0.32em")
      .attr("font-size", 10)
      .text(function (d) { return d.id; });

    sim.on("tick", function () {
      link.attr("x1", function (d) { return d.source.x; })
        .attr("y1", function (d) { return d.source.y; })
        .attr("x2", function (d) { return d.target.x; })
        .attr("y2", function (d) { return d.target.y; });
      node.attr("transform", function (d) { return "translate(" + d.x + "," + d.y + ")"; });
    });
  }

  function renderFilterGroups() {
    var wrap = document.getElementById("filterGroups");
    wrap.innerHTML = "";
    FILTER_KEYS.forEach(function (key) {
      var values = sortedEntries(countBy(corpus, key)).map(function (d) { return d[0]; });
      if (!values.length) return;
      var group = document.createElement("div");
      group.className = "filter-group";
      var h = document.createElement("h3");
      h.setAttribute("data-key", key);
      h.textContent = t("filterLabel_" + key);
      group.appendChild(h);
      var options = document.createElement("div");
      options.className = "filter-options";
      values.forEach(function (v) {
        var label = document.createElement("label");
        var input = document.createElement("input");
        input.type = "checkbox";
        input.value = v;
        input.checked = state.filters[key].indexOf(String(v)) !== -1;
        input.addEventListener("change", function () {
          var selected = Array.from(options.querySelectorAll("input:checked")).map(function (i) { return i.value; });
          setFilter(key, selected);
        });
        var span = document.createElement("span");
        span.textContent = v;
        label.appendChild(input);
        label.appendChild(span);
        options.appendChild(label);
      });
      group.appendChild(options);
      wrap.appendChild(group);
    });
  }

  function renderFilterLabels() {
    document.querySelectorAll(".filter-group h3").forEach(function (h) {
      var key = h.getAttribute("data-key");
      if (key) h.textContent = t("filterLabel_" + key);
    });
  }

  function renderTable(rows) {
    var head = document.getElementById("tableHead");
    var body = document.getElementById("tableBody");
    var cols = [
      ["record_id", "col_record_id"],
      ["source_text", "col_source_text"],
      ["target_text", "col_target_text"],
      ["proper_name_method", "col_proper_name_method"],
      ["human_checked", "col_human_checked"],
      ["road_term_en", "col_road_term_en"],
      ["road_term_zh", "col_road_term_zh"],
      ["source", "col_source"],
    ];

    head.innerHTML = "";
    var tr = document.createElement("tr");
    cols.forEach(function (c) {
      var th = document.createElement("th");
      th.textContent = t(c[1]);
      th.setAttribute("aria-sort", tableSort.key === c[0] ? (tableSort.dir === 1 ? "ascending" : "descending") : "none");
      th.addEventListener("click", function () {
        if (tableSort.key === c[0]) tableSort.dir = -tableSort.dir;
        else { tableSort.key = c[0]; tableSort.dir = 1; }
        writeState();
        render();
      });
      tr.appendChild(th);
    });
    head.appendChild(tr);

    var sorted = rows.slice().sort(function (a, b) {
      var av = a[tableSort.key];
      var bv = b[tableSort.key];
      if (av === null || av === undefined) av = "";
      if (bv === null || bv === undefined) bv = "";
      var cmp = String(av).localeCompare(String(bv), undefined, { numeric: true });
      return cmp * tableSort.dir;
    });

    body.innerHTML = "";
    if (!sorted.length) {
      var row = document.createElement("tr");
      var td = document.createElement("td");
      td.colSpan = cols.length;
      td.textContent = t("noData");
      row.appendChild(td);
      body.appendChild(row);
      return;
    }
    sorted.forEach(function (r) {
      var tr2 = document.createElement("tr");
      cols.forEach(function (c) {
        var td2 = document.createElement("td");
        td2.textContent = r[c[0]] === null || r[c[0]] === undefined ? "" : r[c[0]];
        if (c[0] === "record_id" || c[0] === "human_checked") td2.className = "num";
        tr2.appendChild(td2);
      });
      body.appendChild(tr2);
    });
  }

  function renderTableCount() {
    var rows = filteredRows();
    var el = document.getElementById("tableCount");
    el.textContent = rows.length + " " + t("matches");
  }

  function renderReport() {
    var wrap = document.getElementById("reportContent");
    wrap.innerHTML = "";
    var sections = REPORT[state.lang] || REPORT.en;
    sections.forEach(function (pair) {
      var div = document.createElement("section");
      div.className = "report-section";
      var h = document.createElement("h2");
      h.textContent = pair[0];
      var p = document.createElement("p");
      p.textContent = pair[1];
      div.appendChild(h);
      div.appendChild(p);
      wrap.appendChild(div);
    });
  }

  function renderCodebook() {
    var body = document.getElementById("codebookBody");
    if (!body) return;
    body.innerHTML = "";
    codebook.forEach(function (row) {
      var tr = document.createElement("tr");
      ["field", "allowed", "definition", "rule"].forEach(function (k) {
        var td = document.createElement("td");
        td.textContent = row[k] || "";
        tr.appendChild(td);
      });
      body.appendChild(tr);
    });
  }

  function renderAI() {
    var wrap = document.getElementById("aiContent");
    if (!wrap) return;
    wrap.innerHTML = "";
    var items = AI_TEXT[state.lang] || AI_TEXT.en;
    items.forEach(function (pair) {
      var div = document.createElement("div");
      div.className = "ai-block";
      var h = document.createElement("h2");
      h.textContent = pair[0];
      var p = document.createElement("p");
      p.textContent = pair[1];
      div.appendChild(h);
      div.appendChild(p);
      wrap.appendChild(div);
    });
  }

  function exportCsv() {
    var rows = filteredRows();
    var cols = ["record_id", "source_text", "target_text", "proper_name_method", "human_checked", "road_term_en", "road_term_zh", "source"];
    var lines = [cols.join(",")];
    rows.forEach(function (r) {
      lines.push(cols.map(function (c) {
        var v = r[c] === null || r[c] === undefined ? "" : String(r[c]);
        return '"' + v.replace(/"/g, '""') + '"';
      }).join(","));
    });
    var blob = new Blob(["\ufeff" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = "hk-street-names-sample.csv";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function setControls() {
    document.querySelectorAll(".chart-controls").forEach(function (box) { box.innerHTML = ""; });

    var roadHeat = document.querySelector("#panel-road-heatmap .chart-controls");
    roadHeat.appendChild(selectControl("roadHeatTopN", "topTerms", [5, 10, 20, "all"]));

    var roadChord = document.querySelector("#panel-road-chord .chart-controls");
    roadChord.appendChild(selectControl("roadChordTopN", "topTerms", [5, 10, 20, "all"]));

    var properHeat = document.querySelector("#panel-proper-heatmap .chart-controls");
    properHeat.appendChild(selectControl("properHeatTopN", "topTerms", [3, 5, 10, "all"]));

    var sankey = document.querySelector("#panel-proper-sankey .chart-controls");
    sankey.appendChild(selectControl("sankeyMin", "minFlow", [1, 2, 5]));

    var network = document.querySelector("#panel-proper-network .chart-controls");
    network.appendChild(selectControl("networkTopN", "topNodes", [25, 60, 120, "all"]));
    network.appendChild(selectControl("networkMinWeight", "minWeight", [1, 2, 3]));
    var kw = document.createElement("label");
    kw.innerHTML = "<span>" + t("keyword") + "</span>";
    var kwInput = document.createElement("input");
    kwInput.type = "text";
    kwInput.value = controls.networkKeyword;
    kwInput.addEventListener("input", function () {
      controls.networkKeyword = kwInput.value;
      renderCharts(filteredRows());
    });
    kw.appendChild(kwInput);
    network.appendChild(kw);
  }

  function selectControl(key, labelKey, values) {
    var label = document.createElement("label");
    var span = document.createElement("span");
    span.textContent = t(labelKey);
    span.setAttribute("data-label-key", labelKey);
    var sel = document.createElement("select");
    values.forEach(function (v) {
      var opt = document.createElement("option");
      opt.value = v;
      opt.textContent = v === "all" ? t("all") : v;
      sel.appendChild(opt);
    });
    sel.value = controls[key];
    sel.addEventListener("change", function () {
      controls[key] = isNaN(Number(sel.value)) ? sel.value : Number(sel.value);
      renderCharts(filteredRows());
    });
    label.appendChild(span);
    label.appendChild(sel);
    return label;
  }

  function route() {
    var hash = window.location.hash || "#home";
    var viewName = hash.replace("#", "").split("?")[0] || "home";
    document.querySelectorAll(".view").forEach(function (view) {
      view.hidden = view.getAttribute("data-view") !== viewName;
    });
    document.querySelectorAll(".site-nav a").forEach(function (a) {
      if (a.getAttribute("data-nav") === viewName) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  function bindEvents() {
    document.getElementById("langToggle").addEventListener("click", function () {
      state.lang = state.lang === "en" ? "zh" : "en";
      writeState();
      applyI18n();
      render();
    });
    document.getElementById("searchForm").addEventListener("submit", function (event) {
      event.preventDefault();
      state.q = document.getElementById("searchInput").value;
      state.term = "";
      writeState();
      render();
    });
    document.getElementById("clearSearch").addEventListener("click", function () {
      state.q = "";
      state.term = "";
      document.getElementById("searchInput").value = "";
      writeState();
      render();
    });
    document.getElementById("resetFilters").addEventListener("click", resetFilters);
    document.getElementById("exportCsv").addEventListener("click", exportCsv);
    window.addEventListener("hashchange", route);
  }

  function init() {
    Promise.all([
      fetch(DATA_URL).then(function (r) { return r.json(); }),
      fetch(CODEBOOK_URL).then(function (r) { return r.json(); }),
    ])
      .then(function (results) {
        corpus = results[0];
        codebook = results[1];
        readState();
        setControls();
        renderFilterGroups();
        applyI18n();
        bindEvents();
        route();
        render();
      })
      .catch(function (err) {
        console.error(err);
        document.querySelector("main").insertAdjacentHTML(
          "afterbegin",
          '<div class="load-error">' + "Could not load corpus data: " + err.message + "</div>"
        );
      });
  }

  init();
})();
