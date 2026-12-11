(function () {
  "use strict";

  function stableHash(value) {
    var hash = 0;
    String(value).split("").forEach(function (ch) {
      hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
    });
    return hash;
  }

  function clear(el) {
    d3.select(el).selectAll("*").remove();
  }

  function emptyNote(el) {
    clear(el);
    d3.select(el)
      .append("p")
      .attr("class", "empty-note")
      .text(App.t("noData"));
  }

  function heatmap(el, rows, opts) {
    clear(el);
    var xEntries = App.pickTop(App.countBy(rows, opts.xKey), opts.topN);
    var yEntries = App.pickTop(App.countBy(rows, opts.yKey), opts.topN);
    if (!xEntries.length || !yEntries.length) return emptyNote(el);

    var xVals = xEntries.map(function (d) { return d[0]; });
    var yVals = yEntries.map(function (d) { return d[0]; });
    var width = Math.max(280, el.clientWidth || 420);
    var margin = { top: 12, right: 14, bottom: 70, left: 110 };
    var cellW = Math.max(24, (width - margin.left - margin.right) / Math.max(1, xVals.length));
    var cellH = 26;
    var height = margin.top + margin.bottom + yVals.length * cellH;

    var svg = d3
      .select(el)
      .append("svg")
      .attr("viewBox", "0 0 " + width + " " + height)
      .attr("role", "img");
    var g = svg
      .append("g")
      .attr("transform", "translate(" + margin.left + "," + margin.top + ")");
    var x = d3.scaleBand().domain(xVals).range([0, width - margin.left - margin.right]).padding(0.05);
    var y = d3.scaleBand().domain(yVals).range([0, yVals.length * cellH]).padding(0.05);

    var max = 0;
    var cells = [];
    yVals.forEach(function (yv) {
      xVals.forEach(function (xv) {
        var c = rows.filter(function (r) {
          return r[opts.xKey] === xv && r[opts.yKey] === yv;
        }).length;
        cells.push({ xv: xv, yv: yv, c: c });
        if (c > max) max = c;
      });
    });

    var color = d3
      .scaleSequential(opts.color || d3.interpolateGreens)
      .domain([0, Math.max(1, max)]);

    g.append("g")
      .selectAll("rect")
      .data(cells)
      .join("rect")
      .attr("x", function (d) { return x(d.xv); })
      .attr("y", function (d) { return y(d.yv); })
      .attr("width", x.bandwidth())
      .attr("height", y.bandwidth())
      .attr("fill", function (d) { return d.c ? color(d.c) : "#f0eee7"; })
      .attr("stroke", "#d9d7cf")
      .style("cursor", "pointer")
      .on("click", function (event, d) {
        if (opts.onPick) opts.onPick({ xKey: opts.xKey, xValue: d.xv, yKey: opts.yKey, yValue: d.yv });
      })
      .append("title")
      .text(function (d) { return d.xv + " × " + d.yv + ": " + d.c; });

    g.append("g")
      .selectAll("text")
      .data(xVals)
      .join("text")
      .attr("x", function (d) { return x(d) + x.bandwidth() / 2; })
      .attr("y", yVals.length * cellH + 8)
      .attr("text-anchor", "end")
      .attr("transform", function (d) {
        return "rotate(-35 " + (x(d) + x.bandwidth() / 2) + "," + (yVals.length * cellH + 8) + ")";
      })
      .attr("font-size", 10)
      .text(function (d) { return d; });

    g.append("g")
      .selectAll("text")
      .data(yVals)
      .join("text")
      .attr("x", -6)
      .attr("y", function (d) { return y(d) + y.bandwidth() / 2 + 3; })
      .attr("text-anchor", "end")
      .attr("font-size", 11)
      .text(function (d) { return d; });
  }

  function treemap(el, rows, opts) {
    clear(el);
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
    if (!children.length) return emptyNote(el);

    var width = Math.max(280, el.clientWidth || 420);
    var height = 360;
    var root = d3
      .hierarchy({ name: "root", children: children })
      .sum(function (d) { return d.value || 0; })
      .sort(function (a, b) { return (b.value || 0) - (a.value || 0); });
    d3.treemap().size([width, height]).paddingInner(2).paddingOuter(3).paddingTop(22)(root);

    var svg = d3
      .select(el)
      .append("svg")
      .attr("viewBox", "0 0 " + width + " " + height)
      .attr("role", "img");
    var color = d3.scaleOrdinal(d3.schemeTableau10).domain(children.map(function (d) { return d.name; }));

    svg.append("g")
      .selectAll("text")
      .data(root.children)
      .join("text")
      .attr("x", function (d) { return d.x0 + 4; })
      .attr("y", function (d) { return d.y0 + 14; })
      .attr("font-size", 11)
      .attr("font-weight", 600)
      .attr("fill", "#fff")
      .text(function (d) { return d.data.name; });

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
      .style("cursor", "pointer")
      .on("click", function (event, d) {
        if (opts.onPick) opts.onPick({ street_type: d.data.parent, road_term_zh: d.data.name });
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

  function chord(el, rows, opts) {
    clear(el);
    var en = App.pickTop(App.countBy(rows, "road_term_en"), opts.topN);
    var zh = App.pickTop(App.countBy(rows, "road_term_zh"), opts.topN);
    var enVals = en.map(function (d) { return d[0]; });
    var zhVals = zh.map(function (d) { return d[0]; });
    var names = enVals.concat(zhVals);
    if (!names.length) return emptyNote(el);

    var matrix = names.map(function () { return names.map(function () { return 0; }); });
    rows.forEach(function (r) {
      var i = enVals.indexOf(r.road_term_en);
      var j = zhVals.indexOf(r.road_term_zh);
      if (i !== -1 && j !== -1) {
        matrix[i][enVals.length + j] += 1;
        matrix[enVals.length + j][i] += 1;
      }
    });

    var width = Math.max(300, el.clientWidth || 560);
    var height = Math.min(520, Math.max(340, width * 0.7));
    var radius = Math.min(width, height) / 2 - 60;
    var svg = d3.select(el).append("svg").attr("viewBox", "0 0 " + width + " " + height).attr("role", "img");
    var g = svg.append("g").attr("transform", "translate(" + width / 2 + "," + height / 2 + ")");
    var layout = d3.chord().padAngle(0.03);
    var chords = layout(matrix);
    var arc = d3.arc().innerRadius(radius - 14).outerRadius(radius);
    var ribbon = d3.ribbon().radius(radius - 14);
    var color = d3.scaleOrdinal(d3.schemeTableau10).domain(names);

    g.append("g")
      .selectAll("path")
      .data(chords)
      .join("path")
      .attr("d", ribbon)
      .attr("fill", function (d) { return color(names[d.source.index]); })
      .attr("fill-opacity", 0.5)
      .attr("stroke", "#f4f2ec")
      .style("cursor", "pointer")
      .on("click", function (event, d) {
        if (opts.onPick) opts.onPick({ road_term_en: names[d.source.index], road_term_zh: names[d.target.index] });
      })
      .append("title")
      .text(function (d) { return names[d.source.index] + " ↔ " + names[d.target.index] + ": " + d.source.value; });

    var group = g.append("g").selectAll("g").data(chords.groups).join("g");
    group.append("path")
      .attr("d", arc)
      .attr("fill", function (d) { return color(names[d.index]); })
      .attr("stroke", "#fff")
      .style("cursor", "pointer")
      .on("click", function (event, d) {
        var name = names[d.index];
        if (enVals.indexOf(name) !== -1) opts.onPick && opts.onPick({ road_term_en: name });
        else opts.onPick && opts.onPick({ road_term_zh: name });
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

  function sankey(el, rows, opts) {
    clear(el);
    var leftKey = opts.leftKey || "naming_direction";
    var rightKey = opts.rightKey || "proper_name_method";
    var links = [];
    rows.forEach(function (r) {
      if (r[leftKey] && r[rightKey]) links.push([r[leftKey], r[rightKey]]);
    });
    var agg = d3.rollup(
      links,
      function (v) { return v.length; },
      function (d) { return d[0]; },
      function (d) { return d[1]; }
    );
    var left = App.sortedEntries(App.countBy(rows, leftKey));
    var right = App.sortedEntries(App.countBy(rows, rightKey));
    if (!left.length || !right.length) return emptyNote(el);

    var width = Math.max(280, el.clientWidth || 420);
    var height = Math.max(240, Math.max(left.length, right.length) * 54 + 40);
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
        if (count < (opts.minFlow || 1)) return;
        linkData.push({ l: lname, r: rname, count: count });
      });
    });

    svg.append("g")
      .selectAll("path")
      .data(linkData)
      .join("path")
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
        return "M" + (leftX + nodeW) + "," + y1 + " C" + m1 + "," + y1 + " " + m2 + "," + y2 + " " + rightX + "," + y2;
      })
      .style("cursor", "pointer")
      .on("click", function (event, d) {
        if (opts.onPick) {
          var picked = {};
          picked[leftKey] = d.l;
          picked[rightKey] = d.r;
          opts.onPick(picked);
        }
      })
      .append("title")
      .text(function (d) { return d.l + " → " + d.r + ": " + d.count; });

    function drawNodes(nodes, x, key) {
      var g = svg.append("g");
      g.selectAll("rect")
        .data(nodes)
        .join("rect")
        .attr("x", x)
        .attr("y", function (d) { return d.y; })
        .attr("width", nodeW)
        .attr("height", function (d) { return d.h; })
        .attr("fill", function (d) { return color(d.name); })
        .attr("stroke", "#fff")
        .style("cursor", "pointer")
        .on("click", function (event, d) {
          if (opts.onPick) opts.onPick({ [key]: d.name });
        })
        .append("title")
        .text(function (d) { return d.name + ": " + d.count; });
      g.selectAll("text")
        .data(nodes)
        .join("text")
        .attr("x", x === leftX ? x - 6 : x + nodeW + 6)
        .attr("y", function (d) { return d.y + d.h / 2 + 3; })
        .attr("text-anchor", x === leftX ? "end" : "start")
        .attr("font-size", 11)
        .text(function (d) { return d.name; });
    }
    drawNodes(leftNodes, leftX, leftKey);
    drawNodes(rightNodes, rightX, rightKey);
  }

  function network(el, rows, opts) {
    clear(el);
    var pairs = new Map();
    rows.forEach(function (r) {
      if (!r.en_proper_norm || !r.zh_proper) return;
      var key = r.en_proper_norm + "||" + r.zh_proper;
      pairs.set(key, (pairs.get(key) || 0) + 1);
    });
    var degree = new Map();
    var links = [];
    pairs.forEach(function (w, key) {
      if (w < (opts.minWeight || 1)) return;
      var parts = key.split("||");
      links.push({ source: parts[0], target: parts[1], weight: w });
      degree.set(parts[0], (degree.get(parts[0]) || 0) + w);
      degree.set(parts[1], (degree.get(parts[1]) || 0) + w);
    });
    var nodeSet = Array.from(degree.keys());
    if (opts.keyword) {
      nodeSet = nodeSet.filter(function (n) { return n.toLowerCase().indexOf(opts.keyword.toLowerCase()) !== -1; });
    }
    var sorted = nodeSet.sort(function (a, b) { return degree.get(b) - degree.get(a); });
    var top = opts.topN === "all" ? sorted : sorted.slice(0, opts.topN);
    var topSet = new Set(top);
    links = links.filter(function (l) { return topSet.has(l.source) && topSet.has(l.target); });
    if (!top.length) return emptyNote(el);

    var nodes = top.map(function (name) {
      return {
        id: name,
        group: /^[\u3400-\u9fff]/.test(name) ? "zh" : "en",
        degree: degree.get(name),
      };
    });
    var linkObjs = links.map(function (l) { return { source: l.source, target: l.target, weight: l.weight }; });
    var width = Math.max(320, el.clientWidth || 560);
    var height = 480;
    var svg = d3.select(el).append("svg").attr("viewBox", "0 0 " + width + " " + height).attr("role", "img");
    var zoomG = svg.append("g");
    svg.call(d3.zoom().scaleExtent([0.5, 4]).on("zoom", function (event) { zoomG.attr("transform", event.transform); }));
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
      .style("cursor", "pointer")
      .on("click", function (event, d) { if (opts.onPick) opts.onPick({ term: d.id }); })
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

  function sunburst(el, rows, opts) {
    clear(el);
    var groups = d3.rollup(
      rows,
      function (v) { return v.length; },
      function (r) { return r.proper_name_method; },
      function (r) { return r.phonetic_basis; },
      function (r) { return r.semantic_adjustment; }
    );
    var root = {
      name: "root",
      children: Array.from(groups, function (e1) {
        return {
          name: e1[0],
          children: Array.from(e1[1], function (e2) {
            return {
              name: e2[0],
              children: Array.from(e2[1], function (e3) {
                return { name: e3[0], value: e3[1] };
              }),
            };
          }),
        };
      }),
    };
    if (!root.children.length) return emptyNote(el);

    var width = Math.max(300, el.clientWidth || 420);
    var height = width;
    var radius = width / 2;
    var partition = d3.partition().size([2 * Math.PI, radius]);
    var h = d3.hierarchy(root).sum(function (d) { return d.value || 0; });
    partition(h);
    var arc = d3.arc()
      .startAngle(function (d) { return d.x0; })
      .endAngle(function (d) { return d.x1; })
      .innerRadius(function (d) { return d.y0; })
      .outerRadius(function (d) { return d.y1; });
    var color = d3.scaleOrdinal(d3.schemeTableau10);

    var svg = d3.select(el).append("svg").attr("viewBox", "0 0 " + width + " " + height).attr("role", "img");
    var g = svg.append("g").attr("transform", "translate(" + radius + "," + radius + ")");
    g.append("g")
      .selectAll("path")
      .data(h.descendants().filter(function (d) { return d.depth > 0; }))
      .join("path")
      .attr("d", arc)
      .attr("fill", function (d) { return color(d.data.name); })
      .attr("fill-opacity", function (d) { return d.depth === 3 ? 0.8 : 0.9; })
      .attr("stroke", "#fff")
      .style("cursor", "pointer")
      .on("click", function (event, d) {
        if (opts.onPick) opts.onPick({ depth: d.depth, name: d.data.name });
      })
      .append("title")
      .text(function (d) { return d.data.name + ": " + d.value; });
  }

  function wordcloud(el, rows, opts) {
    clear(el);
    var map = App.countBy(rows, opts.key);
    var entries = App.pickTop(map, opts.topN || 80);
    if (!entries.length) return emptyNote(el);

    var width = Math.max(300, el.clientWidth || 420);
    var height = 340;
    var max = entries[0][1];
    var fontSize = d3.scaleSqrt().domain([1, max]).range([12, 42]);
    var color = d3.scaleOrdinal(d3.schemeTableau10).domain(entries.map(function (d) { return d[0]; }));

    var svg = d3.select(el).append("svg").attr("viewBox", "0 0 " + width + " " + height).attr("role", "img");
    var golden = Math.PI * (3 - Math.sqrt(5));
    entries.forEach(function (entry, i) {
      var angle = i * golden;
      var radius = 18 + Math.sqrt(i) * 24;
      var x = width / 2 + radius * Math.cos(angle);
      var y = height / 2 + radius * Math.sin(angle);
      svg.append("text")
        .attr("x", x)
        .attr("y", y)
        .attr("text-anchor", "middle")
        .attr("font-size", fontSize(entry[1]))
        .attr("font-weight", entry[0] === opts.selected ? 800 : 600)
        .attr("fill", function () { return entry[0] === opts.selected ? "#c73e3a" : color(entry[0]); })
        .attr("stroke", entry[0] === opts.selected ? "#c73e3a" : "none")
        .style("cursor", "pointer")
        .on("click", function () {
          if (opts.onPick) opts.onPick({ term: entry[0] });
        })
        .text(entry[0])
        .append("title")
        .text(entry[0] + ": " + entry[1]);
    });
  }

  function roadNetwork(el, rows, opts) {
    clear(el);
    var pairs = new Map();
    rows.forEach(function (r) {
      if (!r.road_term_en || !r.road_term_zh) return;
      var key = r.road_term_en + "||" + r.road_term_zh;
      pairs.set(key, (pairs.get(key) || 0) + 1);
    });
    var degree = new Map();
    var links = [];
    pairs.forEach(function (w, key) {
      if (w < (opts.minWeight || 1)) return;
      var parts = key.split("||");
      links.push({ source: parts[0], target: parts[1], weight: w });
      degree.set(parts[0], (degree.get(parts[0]) || 0) + w);
      degree.set(parts[1], (degree.get(parts[1]) || 0) + w);
    });
    var nodeSet = Array.from(degree.keys());
    if (opts.keyword) {
      nodeSet = nodeSet.filter(function (n) { return n.toLowerCase().indexOf(opts.keyword.toLowerCase()) !== -1; });
    }
    var sorted = nodeSet.sort(function (a, b) { return degree.get(b) - degree.get(a); });
    var top = opts.topN === "all" ? sorted : sorted.slice(0, opts.topN);
    var topSet = new Set(top);
    links = links.filter(function (l) { return topSet.has(l.source) && topSet.has(l.target); });
    if (!top.length) return emptyNote(el);

    var nodes = top.map(function (name) {
      return { id: name, group: /^[\u3400-\u9fff]/.test(name) ? "zh" : "en", degree: degree.get(name) };
    });
    var linkObjs = links.map(function (l) { return { source: l.source, target: l.target, weight: l.weight }; });
    var width = Math.max(320, el.clientWidth || 560);
    var height = 460;
    var svg = d3.select(el).append("svg").attr("viewBox", "0 0 " + width + " " + height).attr("role", "img");
    var zoomG = svg.append("g");
    svg.call(d3.zoom().scaleExtent([0.5, 4]).on("zoom", function (event) { zoomG.attr("transform", event.transform); }));
    var rScale = d3.scaleSqrt().domain([0, d3.max(nodes, function (d) { return d.degree; }) || 1]).range([5, 18]);
    var color = function (d) { return d.group === "en" ? "#146b46" : "#c73e3a"; };

    var sim = d3.forceSimulation(nodes)
      .force("link", d3.forceLink(linkObjs).id(function (d) { return d.id; }).distance(70).strength(0.4))
      .force("charge", d3.forceManyBody().strength(-180))
      .force("center", d3.forceCenter(width / 2, height / 2))
      .force("collide", d3.forceCollide().radius(function (d) { return rScale(d.degree) + 4; }));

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
      .attr("stroke", function (d) { return d.id === opts.selected ? "#000" : "#fff"; })
      .attr("stroke-width", function (d) { return d.id === opts.selected ? 2.5 : 1.2; })
      .style("cursor", "pointer")
      .on("click", function (event, d) {
        if (opts.onPick) opts.onPick({ term: d.id });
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

  function roadSankey(el, rows, opts) {
    clear(el);
    var links = [];
    rows.forEach(function (r) {
      if (r.road_term_en && r.road_term_zh) links.push([r.road_term_en, r.road_term_zh]);
    });
    var agg = d3.rollup(
      links,
      function (v) { return v.length; },
      function (d) { return d[0]; },
      function (d) { return d[1]; }
    );
    var left = App.sortedEntries(App.countBy(rows, "road_term_en"));
    var right = App.sortedEntries(App.countBy(rows, "road_term_zh"));
    if (!left.length || !right.length) return emptyNote(el);

    var width = Math.max(280, el.clientWidth || 420);
    var height = Math.max(260, Math.max(left.length, right.length) * 34 + 40);
    var nodeW = 16;
    var leftX = 8;
    var rightX = width - nodeW - 8;
    var svg = d3.select(el).append("svg").attr("viewBox", "0 0 " + width + " " + height).attr("role", "img");

    function layout(nodes) {
      var total = d3.sum(nodes, function (d) { return d[1]; }) || 1;
      var gap = 5;
      var usable = height - 20 - gap * (nodes.length - 1);
      var y = 10;
      return nodes.map(function (d) {
        var h = Math.max(10, (d[1] / total) * usable);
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
        if (count < (opts.minFlow || 1)) return;
        linkData.push({ l: lname, r: rname, count: count });
      });
    });

    svg.append("g")
      .selectAll("path")
      .data(linkData)
      .join("path")
      .attr("fill", "none")
      .attr("stroke", function (d) { return color(d.l); })
      .attr("stroke-opacity", 0.45)
      .attr("stroke-width", function (d) { return Math.max(2, Math.min(20, d.count)); })
      .attr("d", function (d) {
        var l = leftPos[d.l];
        var r = rightPos[d.r];
        var y1 = l.y + l.h / 2;
        var y2 = r.y + r.h / 2;
        var m1 = leftX + nodeW + (rightX - leftX - nodeW) * 0.35;
        var m2 = leftX + nodeW + (rightX - leftX - nodeW) * 0.65;
        return "M" + (leftX + nodeW) + "," + y1 + " C" + m1 + "," + y1 + " " + m2 + "," + y2 + " " + rightX + "," + y2;
      })
      .style("cursor", "pointer")
      .on("click", function (event, d) {
        if (opts.onPick) opts.onPick({ road_term_en: d.l, road_term_zh: d.r });
      })
      .append("title")
      .text(function (d) { return d.l + " → " + d.r + ": " + d.count; });

    function drawNodes(nodes, x, key) {
      var g = svg.append("g");
      g.selectAll("rect")
        .data(nodes)
        .join("rect")
        .attr("x", x)
        .attr("y", function (d) { return d.y; })
        .attr("width", nodeW)
        .attr("height", function (d) { return d.h; })
        .attr("fill", function (d) { return color(d.name); })
        .attr("stroke", function (d) { return d.name === opts.selected ? "#000" : "#fff"; })
        .attr("stroke-width", function (d) { return d.name === opts.selected ? 2.5 : 1; })
        .style("cursor", "pointer")
        .on("click", function (event, d) {
          if (opts.onPick) opts.onPick({ [key]: d.name });
        })
        .append("title")
        .text(function (d) { return d.name + ": " + d.count; });
      g.selectAll("text")
        .data(nodes)
        .join("text")
        .attr("x", x === leftX ? x - 6 : x + nodeW + 6)
        .attr("y", function (d) { return d.y + d.h / 2 + 3; })
        .attr("text-anchor", x === leftX ? "end" : "start")
        .attr("font-size", 10)
        .text(function (d) { return d.name; });
    }
    drawNodes(leftNodes, leftX, "road_term_en");
    drawNodes(rightNodes, rightX, "road_term_zh");
  }

  function roadSunburst(el, rows, opts) {
    clear(el);
    var groups = d3.rollup(
      rows,
      function (v) { return v.length; },
      function (r) { return r.road_term_zh; },
      function (r) { return r.road_term_en; }
    );
    var root = {
      name: "root",
      children: Array.from(groups, function (e1) {
        return {
          name: e1[0],
          children: Array.from(e1[1], function (e2) {
            return { name: e2[0], value: e2[1] };
          }),
        };
      }),
    };
    if (!root.children.length) return emptyNote(el);

    var width = Math.max(300, el.clientWidth || 420);
    var height = width;
    var radius = width / 2;
    var partition = d3.partition().size([2 * Math.PI, radius]);
    var h = d3.hierarchy(root).sum(function (d) { return d.value || 0; });
    partition(h);
    var arc = d3.arc()
      .startAngle(function (d) { return d.x0; })
      .endAngle(function (d) { return d.x1; })
      .innerRadius(function (d) { return d.y0; })
      .outerRadius(function (d) { return d.y1; });
    var color = d3.scaleOrdinal(d3.schemeTableau10);

    var svg = d3.select(el).append("svg").attr("viewBox", "0 0 " + width + " " + height).attr("role", "img");
    var g = svg.append("g").attr("transform", "translate(" + radius + "," + radius + ")");
    g.append("g")
      .selectAll("path")
      .data(h.descendants().filter(function (d) { return d.depth > 0; }))
      .join("path")
      .attr("d", arc)
      .attr("fill", function (d) { return color(d.data.name); })
      .attr("fill-opacity", 0.82)
      .attr("stroke", function (d) { return d.data.name === opts.selected ? "#000" : "#fff"; })
      .attr("stroke-width", function (d) { return d.data.name === opts.selected ? 2.5 : 1; })
      .style("cursor", "pointer")
      .on("click", function (event, d) {
        if (opts.onPick) opts.onPick({ depth: d.depth, name: d.data.name });
      })
      .append("title")
      .text(function (d) { return d.data.name + ": " + d.value; });
  }

  function roadTreemapLegacy(el, rows, opts) {
    clear(el);
    var data = opts.focus
      ? rows.filter(function (r) { return r.road_term_zh === opts.focus; })
      : rows;
    var groups = d3.rollup(
      data,
      function (v) { return v.length; },
      function (r) { return r.road_term_zh; },
      function (r) { return r.road_term_en; }
    );
    var minCount = opts.minCount || 1;
    var maxTranslations = opts.maxTranslations || 999;
    function stableHash(value) {
      var hash = 0;
      String(value).split("").forEach(function (ch) {
        hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
      });
      return hash;
    }
    var children = Array.from(groups, function (entry) {
      var subs = Array.from(entry[1], function (sub) {
        return { name: sub[0], value: sub[1], parent: entry[0] };
      })
        .filter(function (sub) { return sub.value >= minCount; })
        .sort(function (a, b) { return b.value - a.value; })
        .slice(0, maxTranslations);
      subs = subs.map(function (sub) {
        sub.shade = (stableHash(entry[0] + "|" + sub.name) % 100) / 100;
        return sub;
      });
      return {
        name: entry[0],
        total: d3.sum(subs, function (sub) { return sub.value; }),
        children: subs,
      };
    }).filter(function (group) { return group.children.length; });

    if (opts.mode === "random") {
      var seed = opts.seed || 42;
      children.sort(function (a, b) {
        var ah = (seed * 9301 + a.name.charCodeAt(0) * 49297 + (a.name.charCodeAt(1) || 0) * 233) % 233280;
        var bh = (seed * 9301 + b.name.charCodeAt(0) * 49297 + (b.name.charCodeAt(1) || 0) * 233) % 233280;
        return ah - bh;
      });
    } else {
      children.sort(function (a, b) { return b.total - a.total; });
    }
    var topN = opts.topN === "all" || !opts.topN ? children.length : Number(opts.topN);
    children = children.slice(0, topN);
    if (!children.length) return emptyNote(el);

    var width = Math.max(300, el.clientWidth || 420);
    var height = Math.max(360, opts.height || el.clientHeight || 600);
    var root = d3
      .hierarchy({ name: "root", children: children })
      .sum(function (d) { return d.value || 0; })
      .sort(function (a, b) { return (b.value || 0) - (a.value || 0); });
    d3.treemap().size([width, height]).paddingInner(3).paddingOuter(4).paddingTop(24)(root);

    var svg = d3.select(el).append("svg").attr("viewBox", "0 0 " + width + " " + height).attr("role", "img");
    svg.append("rect").attr("width", width).attr("height", height).attr("fill", "#1e293b");
    var palette = ["#f59e0b", "#f97316", "#d946ef", "#ec4899", "#84cc16", "#10b981", "#14b8a6", "#6366f1", "#06b6d4", "#3b82f6", "#8b5cf6", "#ef4444"];
    var color = d3.scaleOrdinal(palette).domain(children.map(function (d) { return d.name; }));
    function textColor(name) {
      var c = d3.color(color(name)).rgb();
      var luminance = (0.299 * c.r + 0.587 * c.g + 0.114 * c.b) / 255;
      return luminance > 0.62 ? "#444444" : "#ffffff";
    }

    svg.append("g")
      .selectAll("text")
      .data(root.children)
      .join("text")
      .attr("x", function (d) { return d.x0 + 5; })
      .attr("y", function (d) { return d.y0 + 16; })
      .attr("font-size", 12)
      .attr("font-weight", 400)
      .attr("font-family", "Geist, Noto Sans TC, sans-serif")
      .attr("fill", function (d) { return textColor(d.data.name); })
      .text(function (d) { return d.x1 - d.x0 > 34 ? d.data.name + d.data.total : ""; });

    var leaf = svg.append("g")
      .selectAll("g")
      .data(root.leaves())
      .join("g")
      .attr("transform", function (d) { return "translate(" + d.x0 + "," + d.y0 + ")"; });
    leaf.append("rect")
      .attr("width", function (d) { return Math.max(0, d.x1 - d.x0); })
      .attr("height", function (d) { return Math.max(0, d.y1 - d.y0); })
      .attr("fill", function (d) { return color(d.data.parent); })
      .attr("fill-opacity", 1)
      .attr("stroke", function (d) { return d.data.name === opts.selected ? "#ffffff" : "#020617"; })
      .attr("stroke-width", function (d) { return d.data.name === opts.selected ? 2.5 : 1; })
      .style("cursor", "pointer")
      .on("click", function (event, d) {
        if (opts.onPick) opts.onPick({ road_term_zh: d.data.parent, road_term_en: d.data.name });
      })
      .append("title")
      .text(function (d) { return d.data.parent + " → " + d.data.name + ": " + d.value; });
    leaf.append("text")
      .attr("x", 5)
      .attr("y", 18)
      .attr("font-size", 12)
      .attr("font-weight", 400)
      .attr("font-family", "Geist, Noto Sans TC, sans-serif")
      .attr("fill", function (d) { return textColor(d.data.parent); })
      .text(function (d) {
        return d.x1 - d.x0 > 34 && d.y1 - d.y0 > 18 ? d.data.name : "";
      });
    svg.attr("opacity", 0).transition().duration(200).attr("opacity", 1);
  }

  function roadTreemap(el, rows, opts) {
    clear(el);
    var data = rows;
    if (opts.focusZh && opts.focusEn) {
      data = rows.filter(function (r) {
        return r.road_term_zh === opts.focusZh && r.road_term_en === opts.focusEn;
      });
    } else if (opts.focusZh) {
      data = rows.filter(function (r) { return r.road_term_zh === opts.focusZh; });
    }
    var groups = d3.rollup(
      data,
      function (v) { return v.length; },
      function (r) { return r.road_term_zh; },
      function (r) { return r.road_term_en; }
    );
    var minCount = opts.minCount || 1;
    var maxTranslations = opts.maxTranslations || 999;
    var children = Array.from(groups, function (entry) {
      var subs = Array.from(entry[1], function (sub) {
        return { name: sub[0], value: sub[1], parent: entry[0] };
      })
        .filter(function (sub) { return sub.value >= minCount; })
        .sort(function (a, b) { return b.value - a.value; })
        .slice(0, maxTranslations);
      subs = subs.map(function (sub, index) {
        sub.shade = subs.length <= 1 ? 0.35 : index / (subs.length - 1);
        return sub;
      });
      return {
        name: entry[0],
        total: d3.sum(subs, function (sub) { return sub.value; }),
        children: subs,
      };
    }).filter(function (group) { return group.children.length; });

    if (opts.mode === "random") {
      var seed = opts.seed || 42;
      children.sort(function (a, b) {
        var ah = (seed * 9301 + a.name.charCodeAt(0) * 49297 + (a.name.charCodeAt(1) || 0) * 233) % 233280;
        var bh = (seed * 9301 + b.name.charCodeAt(0) * 49297 + (b.name.charCodeAt(1) || 0) * 233) % 233280;
        return ah - bh;
      });
    } else {
      children.sort(function (a, b) { return b.total - a.total; });
    }
    var topN = opts.topN === "all" || !opts.topN ? children.length : Number(opts.topN);
    children = children.slice(0, topN);
    if (!children.length) return emptyNote(el);

    var width = Math.max(300, el.clientWidth || 420);
    var height = Math.max(360, opts.height || el.clientHeight || 600);
    var root = d3
      .hierarchy({ name: "root", children: children })
      .sum(function (d) { return d.value || 0; })
      .sort(function (a, b) { return (b.value || 0) - (a.value || 0); });
    d3.treemap().size([width, height]).paddingInner(2).paddingOuter(4).paddingTop(24)(root);

    var palette = [
      "#146b46", "#0c4a2f", "#c73e3a", "#6e7b75", "#b68a25", "#2f6f5e",
      "#8c5b3b", "#1f5f8b", "#7a3e65", "#4f6b2f", "#9b4f20", "#3c6e7e",
      "#8a7a2a", "#5d3a8a", "#a34d63", "#2d7f68",
    ];
    var groupNames = Array.from(new Set(
      rows.map(function (row) { return row.road_term_zh; }).filter(Boolean)
    )).sort();
    var colorMap = new Map();
    groupNames.forEach(function (name, index) {
      var fill = index < palette.length
        ? palette[index]
        : d3.hsl((index * 137.508) % 360, 0.55, 0.42).formatHex();
      colorMap.set(name, fill);
    });
    function color(name) {
      return colorMap.get(name) || "#6e7b75";
    }
    function leafColor(d) {
      var base = d3.color(color(d.data.parent));
      var start = base.darker(1.0);
      var end = base.brighter(1.1);
      return d3.interpolateRgb(start, end)(0.08 + 0.72 * (d.data.shade || 0.35));
    }
    function textColor(bg) {
      var c = d3.color(bg).rgb();
      var luminance = (0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b) / 255;
      return luminance > 0.57 ? "#101512" : "#ffffff";
    }

    var svg = d3
      .select(el)
      .append("svg")
      .attr("viewBox", "0 0 " + width + " " + height)
      .attr("role", "img");

    svg.append("g")
      .selectAll("rect")
      .data(root.children)
      .join("rect")
      .attr("x", function (d) { return d.x0; })
      .attr("y", function (d) { return d.y0; })
      .attr("width", function (d) { return Math.max(0, d.x1 - d.x0); })
      .attr("height", function (d) { return Math.max(0, d.y1 - d.y0); })
      .attr("fill", function (d) { return d3.color(color(d.data.name)).darker(0.45); })
      .attr("stroke", "#f4f2ec")
      .attr("stroke-width", 1.5)
      .style("cursor", "pointer")
      .on("click", function (event, d) {
        if (opts.onPick) opts.onPick({ road_term_zh: d.data.name, road_term_en: "" });
      })
      .append("title")
      .text(function (d) { return d.data.name + ": " + d.data.total; });

    svg.append("g")
      .selectAll("text")
      .data(root.children)
      .join("text")
      .attr("x", function (d) { return d.x0 + 6; })
      .attr("y", function (d) { return d.y0 + 17; })
      .attr("font-family", "Geist, Noto Sans TC, sans-serif")
      .attr("font-size", 12)
      .attr("font-weight", 700)
      .attr("fill", "#101512")
      .attr("stroke", "#f4f2ec")
      .attr("stroke-width", 3)
      .attr("paint-order", "stroke")
      .attr("pointer-events", "none")
      .text(function (d) { return d.x1 - d.x0 > 44 ? d.data.name : ""; });

    var leaf = svg.append("g")
      .selectAll("g")
      .data(root.leaves())
      .join("g")
      .attr("transform", function (d) { return "translate(" + d.x0 + "," + d.y0 + ")"; });

    leaf.append("rect")
      .attr("width", function (d) { return Math.max(0, d.x1 - d.x0); })
      .attr("height", function (d) { return Math.max(0, d.y1 - d.y0); })
      .attr("fill", leafColor)
      .attr("stroke", function (d) { return d.data.name === opts.selected ? "#000" : "#f4f2ec"; })
      .attr("stroke-width", function (d) { return d.data.name === opts.selected ? 2.5 : 1; })
      .style("cursor", "pointer")
      .on("click", function (event, d) {
        if (opts.onPick) opts.onPick({ road_term_zh: d.data.parent, road_term_en: d.data.name });
      })
      .append("title")
      .text(function (d) { return d.data.parent + " → " + d.data.name + ": " + d.value; });

    leaf.append("text")
      .each(function (d) {
        var w = d.x1 - d.x0;
        var h = d.y1 - d.y0;
        var fill = leafColor(d);
        var fg = textColor(fill);
        var label = d.data.name;
        var value = d.value;
        var fontSize = w > 120 && h > 46 ? 13 : w > 64 ? 11 : 9;
        var chars = Math.max(2, Math.floor((w - 10) / (fontSize * 0.62)));
        if (label.length > chars) label = label.slice(0, Math.max(1, chars - 1)) + "…";
        var text = d3.select(this)
          .attr("text-anchor", "middle")
          .attr("font-family", "Geist, Noto Sans TC, sans-serif")
          .attr("font-size", fontSize)
          .attr("font-weight", 600)
          .attr("fill", fg)
          .attr("pointer-events", "none");
        if (h >= fontSize * 2 + 8 && w >= 48) {
          text.attr("x", w / 2).attr("y", h / 2 - 3);
          text.append("tspan").attr("x", w / 2).text(label);
          text.append("tspan").attr("x", w / 2).attr("dy", fontSize + 3).text(value);
        } else if (h >= 13 && w >= 28) {
          text.attr("x", w / 2).attr("y", h / 2 + fontSize * 0.35);
          text.text(label + " " + value);
        } else if (h >= 10) {
          text.attr("x", w / 2).attr("y", h / 2 + 3).attr("font-size", 8).text(value);
        }
      });
  }

  function roadSankeyPage(el, rows, opts) {
    clear(el);
    var leftAll = App.sortedEntries(App.countBy(rows, "road_term_en"));
    if (opts.mode === "random") {
      var seed = opts.seed || 42;
      leftAll = leftAll.slice().sort(function (a, b) {
        var ah = (seed * 9301 + a[0].charCodeAt(0) * 49297 + (a[0].charCodeAt(1) || 0) * 233) % 233280;
        var bh = (seed * 9301 + b[0].charCodeAt(0) * 49297 + (b[0].charCodeAt(1) || 0) * 233) % 233280;
        return ah - bh;
      });
    }
    var topN = opts.topN === "all" || !opts.topN ? leftAll.length : Number(opts.topN);
    var left = leftAll.slice(0, topN);
    var leftSet = new Set(left.map(function (d) { return d[0]; }));
    var filtered = rows.filter(function (r) { return leftSet.has(r.road_term_en); });
    var perLeft = d3.rollup(
      filtered,
      function (v) { return v.length; },
      function (r) { return r.road_term_en; },
      function (r) { return r.road_term_zh; }
    );

    var linkData = [];
    var rightTotals = new Map();
    left.forEach(function (entry) {
      var en = entry[0];
      var rights = App.sortedEntries(perLeft.get(en) || new Map());
      rights
        .filter(function (d) { return d[1] >= (opts.minFlow || 1); })
        .slice(0, opts.maxTranslations || 999)
        .forEach(function (d) {
          linkData.push({ l: en, r: d[0], count: d[1] });
          rightTotals.set(d[0], (rightTotals.get(d[0]) || 0) + d[1]);
        });
    });
    var right = App.sortedEntries(rightTotals);
    if (!left.length || !right.length) return emptyNote(el);

    var width = Math.max(300, el.clientWidth || 420);
    var height = Math.max(620, opts.height || Math.max(left.length, right.length) * 34 + 40);
    var nodeW = 12;
    var leftX = 16;
    var rightX = width - nodeW - 16;
    var svg = d3.select(el).append("svg").attr("viewBox", "0 0 " + width + " " + height).attr("role", "img");

    function layout(nodes) {
      var total = d3.sum(nodes, function (d) { return d[1]; }) || 1;
      var gap = 5;
      var usable = height - 24 - gap * (nodes.length - 1);
      var y = 12;
      return nodes.map(function (d) {
        var h = Math.max(10, (d[1] / total) * usable);
        var pos = { name: d[0], count: d[1], y: y, h: h };
        y += h + gap;
        return pos;
      });
    }
    var leftNodes = layout(left);
    var rightNodes = layout(right);
    var leftPos = Object.fromEntries(leftNodes.map(function (d) { return [d.name, d]; }));
    var rightPos = Object.fromEntries(rightNodes.map(function (d) { return [d.name, d]; }));
    var palette = ["#146b46", "#0c4a2f", "#c73e3a", "#6e7b75", "#b68a25", "#2f6f5e", "#8c5b3b", "#1f5f8b"];
    var color = d3.scaleOrdinal(palette).domain(left.concat(right).map(function (d) { return d[0]; }));

    svg.append("g")
      .selectAll("path")
      .data(linkData)
      .join("path")
      .attr("fill", "none")
      .attr("stroke", function (d) { return color(d.l); })
      .attr("stroke-opacity", 0.42)
      .attr("stroke-width", function (d) { return Math.max(1.5, Math.min(22, d.count)); })
      .attr("d", function (d) {
        var l = leftPos[d.l];
        var r = rightPos[d.r];
        var y1 = l.y + l.h / 2;
        var y2 = r.y + r.h / 2;
        var m1 = leftX + nodeW + (rightX - leftX - nodeW) * 0.35;
        var m2 = leftX + nodeW + (rightX - leftX - nodeW) * 0.65;
        return "M" + (leftX + nodeW) + "," + y1 + " C" + m1 + "," + y1 + " " + m2 + "," + y2 + " " + rightX + "," + y2;
      })
      .style("cursor", "pointer")
      .on("click", function (event, d) {
        if (opts.onPick) opts.onPick({ road_term_en: d.l, road_term_zh: d.r });
      })
      .append("title")
      .text(function (d) { return d.l + " → " + d.r + ": " + d.count; });

    function drawNodes(nodes, x, key) {
      var g = svg.append("g");
      g.selectAll("rect")
        .data(nodes)
        .join("rect")
        .attr("x", x)
        .attr("y", function (d) { return d.y; })
        .attr("width", nodeW)
        .attr("height", function (d) { return d.h; })
        .attr("fill", function (d) { return color(d.name); })
        .attr("stroke", function (d) { return d.name === opts.selected ? "#000" : "#f4f2ec"; })
        .attr("stroke-width", function (d) { return d.name === opts.selected ? 2.5 : 1; })
        .style("cursor", "pointer")
        .on("click", function (event, d) {
          if (opts.onPick) opts.onPick({ [key]: d.name });
        })
        .append("title")
        .text(function (d) { return d.name + ": " + d.count; });
      g.selectAll("text")
        .data(nodes)
        .join("text")
        .attr("x", x === leftX ? x - 8 : x + nodeW + 8)
        .attr("y", function (d) { return d.y + d.h / 2 + 4; })
        .attr("text-anchor", x === leftX ? "end" : "start")
        .attr("font-family", "Geist, Noto Sans TC, sans-serif")
        .attr("font-size", 12)
        .attr("fill", "#101512")
        .attr("pointer-events", "none")
        .text(function (d) { return d.name; });
    }
    drawNodes(leftNodes, leftX, "road_term_en");
    drawNodes(rightNodes, rightX, "road_term_zh");
  }

  function roadSankey3(el, rows, opts) {
    clear(el);
    var minCount = opts.minCount || 1;
    var maxZh = opts.maxZh || 999;
    var maxBack = opts.maxBack || 999;

    var lm = d3.rollup(
      rows,
      function (v) { return v.length; },
      function (r) { return r.road_term_en; },
      function (r) { return r.road_term_zh; }
    );
    var mr = d3.rollup(
      rows,
      function (v) { return v.length; },
      function (r) { return r.road_term_zh; },
      function (r) { return r.road_term_en; }
    );

    var enTerms = App.sortedEntries(App.countBy(rows, "road_term_en")).map(function (d) { return d[0]; });
    if (opts.mode === "random") {
      var seed = opts.seed || 42;
      enTerms.sort(function (a, b) {
        var ah = (seed * 9301 + a.charCodeAt(0) * 49297 + (a.charCodeAt(1) || 0) * 233) % 233280;
        var bh = (seed * 9301 + b.charCodeAt(0) * 49297 + (b.charCodeAt(1) || 0) * 233) % 233280;
        return ah - bh;
      });
    } else {
      enTerms.sort(function (a, b) {
        var av = 0, bv = 0;
        (lm.get(a) || new Map()).forEach(function (v) { av += v; });
        (lm.get(b) || new Map()).forEach(function (v) { bv += v; });
        return bv - av;
      });
    }
    var topN = opts.topN === "all" || !opts.topN ? enTerms.length : Number(opts.topN);
    enTerms = enTerms.slice(0, topN);

    var leftNodes = [];
    var middleSet = new Map();
    enTerms.forEach(function (en) {
      var zhMap = lm.get(en) || new Map();
      var links = Array.from(zhMap.entries())
        .filter(function (d) { return d[1] >= minCount; })
        .sort(function (a, b) { return b[1] - a[1]; })
        .slice(0, maxZh);
      var total = d3.sum(links, function (d) { return d[1]; });
      if (!links.length) return;
      var node = { name: en, total: total, links: links };
      leftNodes.push(node);
      links.forEach(function (link) {
        middleSet.set(link[0], (middleSet.get(link[0]) || 0) + link[1]);
      });
    });
    if (!leftNodes.length) return emptyNote(el);

    var middleNodes = Array.from(middleSet.entries()).map(function (d) {
      return { name: d[0], total: d[1], links: [] };
    }).sort(function (a, b) { return b.total - a.total; });
    var middleIndex = new Map(middleNodes.map(function (d) { return [d.name, d]; }));

    var rightSet = new Map();
    middleNodes.forEach(function (m) {
      var enMap = mr.get(m.name) || new Map();
      var links = Array.from(enMap.entries())
        .filter(function (d) { return d[1] >= minCount; })
        .sort(function (a, b) { return b[1] - a[1]; })
        .slice(0, maxBack);
      m.links = links;
      links.forEach(function (link) {
        rightSet.set(link[0], (rightSet.get(link[0]) || 0) + link[1]);
      });
    });
    var rightNodes = Array.from(rightSet.entries()).map(function (d) {
      return { name: d[0], total: d[1] };
    }).sort(function (a, b) { return b.total - a.total; });

    var width = Math.max(760, el.clientWidth || 960);
    var usableHeight = Math.max(900, Math.max(leftNodes.length, middleNodes.length, rightNodes.length) * 42 + 100);
    var height = usableHeight + 80;
    var leftX = 200;
    var nodeW = 12;
    var midX = width / 2;
    var rightX = width - 200 - nodeW;
    var gap = 22;

    function stack(nodes, totalFlow) {
      var total = d3.sum(nodes, function (d) { return d.total; }) || 1;
      var usable = usableHeight - gap * (nodes.length - 1);
      var y = 40;
      return nodes.map(function (d) {
        var h = Math.max(6, (d.total / total) * usable);
        d.y0 = y;
        d.y1 = y + h;
        y += h + gap;
        return d;
      });
    }
    var flowTotal = d3.sum(leftNodes, function (d) { return d.total; }) || 1;
    stack(leftNodes, flowTotal);
    stack(middleNodes, d3.sum(middleNodes, function (d) { return d.total; }));
    stack(rightNodes, d3.sum(rightNodes, function (d) { return d.total; }));

    var leftIndex = new Map(leftNodes.map(function (d) { return [d.name, d]; }));
    var rightIndex = new Map(rightNodes.map(function (d) { return [d.name, d]; }));
    var palette = ["#146b46", "#0c4a2f", "#c73e3a", "#6e7b75", "#b68a25", "#2f6f5e", "#8c5b3b", "#1f5f8b"];
    function color(name) {
      var hash = 0;
      String(name).split("").forEach(function (ch) {
        hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
      });
      return palette[hash % palette.length];
    }

    var linkData = [];
    var middleIn = new Map();
    middleNodes.forEach(function (m) { middleIn.set(m.name, m.y0); });
    leftNodes.forEach(function (l) {
      var sy = l.y0;
      l.links.forEach(function (link) {
        var zh = link[0];
        var count = link[1];
        var m = middleIndex.get(zh);
        if (!m) return;
        var sh = (count / l.total) * (l.y1 - l.y0);
        var ty = middleIn.get(zh);
        var th = (count / m.total) * (m.y1 - m.y0);
        linkData.push({
          source: l.name,
          target: m.name,
          color: color(l.name),
          sx: leftX + nodeW,
          tx: midX,
          sy0: sy,
          sy1: sy + sh,
          ty0: ty,
          ty1: ty + th,
          count: count,
        });
        sy += sh;
        middleIn.set(zh, ty + th);
      });
    });

    var middleOut = new Map();
    middleNodes.forEach(function (m) { middleOut.set(m.name, m.y0); });
    middleNodes.forEach(function (m) {
      var sy = m.y0;
      m.links.forEach(function (link) {
        var en = link[0];
        var count = link[1];
        var r = rightIndex.get(en);
        if (!r) return;
        var sh = (count / m.total) * (m.y1 - m.y0);
        var ty = middleOut.get(m.name);
        var th = (count / r.total) * (r.y1 - r.y0);
        linkData.push({
          source: m.name,
          target: r.name,
          color: color(m.name),
          sx: midX + nodeW,
          tx: rightX,
          sy0: ty,
          sy1: ty + th,
          ty0: ty,
          ty1: ty + th,
          count: count,
        });
        middleOut.set(m.name, ty + th);
      });
    });

    var svg = d3
      .select(el)
      .append("svg")
      .attr("viewBox", "0 0 " + width + " " + height)
      .attr("preserveAspectRatio", "xMinYMin meet")
      .attr("role", "img");

    function allLinks() { return d3.select(el).selectAll("path.sankey-link"); }
    function allNodes() { return d3.select(el).selectAll("rect.sankey-node"); }
    function allLabels() { return d3.select(el).selectAll("text.sankey-label"); }
    function resetHighlight() {
      allLinks().transition().duration(120).attr("fill-opacity", 0.55);
      allNodes().transition().duration(120).attr("opacity", 1);
      allLabels().transition().duration(120).attr("opacity", 1);
    }
    function highlightPair(source, target) {
      allLinks().transition().duration(120).attr("fill-opacity", function (d) {
        return d.source === source && d.target === target ? 0.9 : 0.08;
      });
      allNodes().transition().duration(120).attr("opacity", function (d) {
        return d.name === source || d.name === target ? 1 : 0.2;
      });
      allLabels().transition().duration(120).attr("opacity", function (d) {
        return d.name === source || d.name === target ? 1 : 0.2;
      });
    }
    function highlightNode(name) {
      allLinks().transition().duration(120).attr("fill-opacity", function (d) {
        return d.source === name || d.target === name ? 0.9 : 0.08;
      });
      allNodes().transition().duration(120).attr("opacity", function (d) {
        return d.name === name ? 1 : 0.2;
      });
      allLabels().transition().duration(120).attr("opacity", function (d) {
        return d.name === name ? 1 : 0.2;
      });
    }

    var defs = svg.append("defs");
    linkData.forEach(function (d, index) {
      d.gradientId = "sankey-gradient-" + index;
      var gradient = defs.append("linearGradient")
        .attr("id", d.gradientId)
        .attr("x1", "0%")
        .attr("x2", "100%")
        .attr("y1", "0%")
        .attr("y2", "0%");
      gradient.append("stop").attr("offset", "0%").attr("stop-color", color(d.source));
      gradient.append("stop").attr("offset", "100%").attr("stop-color", color(d.target));
    });

    var linkPaths = svg.append("g")
      .selectAll("path")
      .data(linkData)
      .join("path")
      .attr("class", "sankey-link")
      .attr("fill", function (d) { return "url(#" + d.gradientId + ")"; })
      .attr("fill-opacity", 0.55)
      .attr("stroke", "none")
      .attr("d", function (d) {
        var dx = d.tx - d.sx;
        return "M" + d.sx + "," + d.sy0 +
          " C" + (d.sx + dx * 0.4) + "," + d.sy0 + " " + (d.tx - dx * 0.4) + "," + d.ty0 + " " + d.tx + "," + d.ty0 +
          " L" + d.tx + "," + d.ty1 +
          " C" + (d.tx - dx * 0.4) + "," + d.ty1 + " " + (d.sx + dx * 0.4) + "," + d.sy1 + " " + d.sx + "," + d.sy1 + " Z";
      });
    linkPaths.append("title").text(function (d) { return d.source + " → " + d.target + ": " + d.count; });
    linkPaths
      .on("mouseover", function (event, d) { highlightPair(d.source, d.target); })
      .on("mouseout", resetHighlight);

    function drawNodes(nodes, x, anchor) {
      var g = svg.append("g");
      var rects = g.selectAll("rect")
        .data(nodes)
        .join("rect")
        .attr("class", "sankey-node")
        .attr("x", x)
        .attr("y", function (d) { return d.y0; })
        .attr("width", nodeW)
        .attr("height", function (d) { return Math.max(2, d.y1 - d.y0); })
        .attr("fill", function (d) { return color(d.name); })
        .attr("stroke", "#f4f2ec")
        .attr("stroke-width", 1);
      rects.append("title").text(function (d) { return d.name + ": " + d.total; });
      rects
        .on("mouseover", function (event, d) { highlightNode(d.name); })
        .on("mouseout", resetHighlight);
      g.selectAll("text")
        .data(nodes)
        .join("text")
        .attr("class", "sankey-label")
        .attr("x", anchor === "end" ? x - 10 : x + nodeW + 10)
        .attr("y", function (d) { return (d.y0 + d.y1) / 2 + 4; })
        .attr("text-anchor", anchor === "end" ? "end" : "start")
        .attr("font-size", 12)
        .attr("font-weight", 600)
        .attr("fill", "#101512")
        .attr("stroke", "#f4f2ec")
        .attr("stroke-width", 3)
        .attr("paint-order", "stroke")
        .text(function (d) { return d.name; });
    }

    drawNodes(leftNodes, leftX, "end");
    drawNodes(middleNodes, midX, "end");
    drawNodes(rightNodes, rightX, "start");
  }

  function roadSunburst3(el, rows, opts) {
    clear(el);
    var minCount = opts.minCount || 1;
    var maxZh = opts.maxZh || 999;
    var maxBack = opts.maxBack || 999;

    var lm = d3.rollup(
      rows,
      function (v) { return v.length; },
      function (r) { return r.road_term_en; },
      function (r) { return r.road_term_zh; }
    );
    var mr = d3.rollup(
      rows,
      function (v) { return v.length; },
      function (r) { return r.road_term_zh; },
      function (r) { return r.road_term_en; }
    );

    var enTerms = App.sortedEntries(App.countBy(rows, "road_term_en")).map(function (d) { return d[0]; });
    if (opts.mode === "random") {
      var seed = opts.seed || 42;
      enTerms.sort(function (a, b) {
        var ah = (seed * 9301 + a.charCodeAt(0) * 49297 + (a.charCodeAt(1) || 0) * 233) % 233280;
        var bh = (seed * 9301 + b.charCodeAt(0) * 49297 + (b.charCodeAt(1) || 0) * 233) % 233280;
        return ah - bh;
      });
    } else {
      enTerms.sort(function (a, b) {
        var av = 0, bv = 0;
        (lm.get(a) || new Map()).forEach(function (v) { av += v; });
        (lm.get(b) || new Map()).forEach(function (v) { bv += v; });
        return bv - av;
      });
    }
    var topN = opts.topN === "all" || !opts.topN ? enTerms.length : Number(opts.topN);
    enTerms = enTerms.slice(0, topN);

    var root = {
      name: "ROOT",
      children: enTerms.map(function (en) {
        var zhMap = lm.get(en) || new Map();
        var zhLinks = Array.from(zhMap.entries())
          .filter(function (d) { return d[1] >= minCount; })
          .sort(function (a, b) { return b[1] - a[1]; })
          .slice(0, maxZh);
        return {
          name: en,
          children: zhLinks.map(function (zhLink) {
            var zh = zhLink[0];
            var enMap = mr.get(zh) || new Map();
            var back = Array.from(enMap.entries())
              .filter(function (d) { return d[1] >= minCount; })
              .sort(function (a, b) { return b[1] - a[1]; })
              .slice(0, maxBack);
            return {
              name: zh,
              children: back.map(function (backLink) {
                return { name: backLink[0], value: backLink[1] };
              }),
            };
          }),
        };
      }),
    };
    if (!root.children.length) return emptyNote(el);

    var baseSize = Math.max(420, el.clientWidth || 760);
    var radius = Math.min(420, baseSize / 2);
    var pad = 110;
    var width = radius * 2 + pad * 2;
    var height = width;
    var hierarchy = d3.hierarchy(root).sum(function (d) { return d.value || 0; });
    d3.partition().size([2 * Math.PI, radius])(hierarchy);

    var palette = ["#146b46", "#0c4a2f", "#c73e3a", "#6e7b75", "#b68a25", "#2f6f5e", "#8c5b3b", "#1f5f8b"];
    function color(name) {
      var hash = 0;
      String(name).split("").forEach(function (ch) { hash = (hash * 31 + ch.charCodeAt(0)) >>> 0; });
      return palette[hash % palette.length];
    }

    var svg = d3.select(el).append("svg")
      .attr("viewBox", "0 0 " + width + " " + height)
      .attr("preserveAspectRatio", "xMidYMid meet")
      .attr("role", "img");
    var g = svg.append("g").attr("transform", "translate(" + (radius + pad) + "," + (radius + pad) + ")");
    var arc = d3.arc()
      .startAngle(function (d) { return d.x0; })
      .endAngle(function (d) { return d.x1; })
      .innerRadius(function (d) { return d.y0; })
      .outerRadius(function (d) { return d.y1; });

    g.append("g")
      .selectAll("path")
      .data(hierarchy.descendants().filter(function (d) { return d.depth > 0; }))
      .join("path")
      .attr("d", arc)
      .attr("fill", function (d) { return color(d.data.name); })
      .attr("fill-opacity", 0.82)
      .attr("stroke", "#f4f2ec")
      .attr("stroke-width", 1)
      .append("title")
      .text(function (d) { return d.data.name + ": " + d.value; });

    g.append("g")
      .selectAll("text")
      .data(hierarchy.descendants().filter(function (d) { return d.depth > 0; }))
      .join("text")
      .attr("transform", function (d) {
        var mid = (d.x0 + d.x1) / 2;
        var r = d.y1 + 10;
        var x = r * Math.sin(mid - Math.PI / 2);
        var y = -r * Math.cos(mid - Math.PI / 2);
        var rotate = mid * 180 / Math.PI - 90;
        return "translate(" + x + "," + y + ") rotate(" + rotate + ")" + (mid > Math.PI ? " rotate(180)" : "");
      })
      .attr("dy", "0.32em")
      .attr("text-anchor", function (d) { return midTextAnchor(d); })
      .attr("font-size", 10)
      .attr("font-weight", 600)
      .attr("fill", "#101512")
      .attr("stroke", "#f4f2ec")
      .attr("stroke-width", 2)
      .attr("paint-order", "stroke")
      .text(function (d) { return d.data.name; });

    function midTextAnchor(d) {
      var mid = (d.x0 + d.x1) / 2;
      return mid > Math.PI ? "end" : "start";
    }
  }

  function roadSunburst3(el, rows, opts) {
    clear(el);
    var minCount = opts.minCount || 1;
    var maxZh = opts.maxZh || 5;
    var maxBack = opts.maxBack || 5;
    var lm = d3.rollup(
      rows,
      function (v) { return v.length; },
      function (r) { return r.road_term_en; },
      function (r) { return r.road_term_zh; }
    );
    var mr = d3.rollup(
      rows,
      function (v) { return v.length; },
      function (r) { return r.road_term_zh; },
      function (r) { return r.road_term_en; }
    );
    var terms = App.sortedEntries(App.countBy(rows, "road_term_en"));
    if (opts.mode === "random") {
      var seed = opts.seed || 42;
      terms.sort(function (a, b) {
        var ah = (seed * 9301 + a[0].charCodeAt(0) * 49297 + (a[0].charCodeAt(1) || 0) * 233) % 233280;
        var bh = (seed * 9301 + b[0].charCodeAt(0) * 49297 + (b[0].charCodeAt(1) || 0) * 233) % 233280;
        return ah - bh;
      });
    }
    var topN = opts.topN === "all" || !opts.topN ? terms.length : Number(opts.topN);
    terms = terms.slice(0, topN);

    var children = [];
    terms.forEach(function (entry) {
      var en = entry[0];
      var zhLinks = Array.from((lm.get(en) || new Map()).entries())
        .filter(function (d) { return d[1] >= minCount; })
        .sort(function (a, b) { return b[1] - a[1]; })
        .slice(0, maxZh);
      if (!zhLinks.length) return;
      children.push({
        name: en,
        children: zhLinks.map(function (zhEntry) {
          var back = Array.from((mr.get(zhEntry[0]) || new Map()).entries())
            .filter(function (d) { return d[1] >= minCount; })
            .sort(function (a, b) { return b[1] - a[1]; })
            .slice(0, maxBack)
            .map(function (d) { return { name: d[0], value: d[1] }; });
          return { name: zhEntry[0], children: back };
        }),
      });
    });
    if (!children.length) return emptyNote(el);

    var availableW = el.clientWidth || 760;
    var availableH = el.clientHeight || 760;
    var size = Math.max(360, Math.min(availableW, availableH));
    var radius = size / 2 - 24;
    var root = d3.hierarchy({ name: "ROOT", children: children }).sum(function (d) {
      return d.value || 0;
    });
    d3.partition().size([2 * Math.PI, radius])(root);

    var palette = ["#146b46", "#0c4a2f", "#c73e3a", "#6e7b75", "#b68a25", "#2f6f5e", "#8c5b3b", "#1f5f8b"];
    function colorFor(name) {
      var hash = 0;
      String(name).split("").forEach(function (ch) {
        hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
      });
      return palette[hash % palette.length];
    }
    function arcColor(d) {
      var top = d.ancestors()[d.depth - 1] || d;
      var base = d3.color(colorFor(top.data.name));
      var end = base.brighter(1.05);
      var t = d.depth === 1 ? 0.15 : d.depth === 2 ? 0.48 : 0.78;
      return d3.interpolateRgb(base.darker(0.55), end)(t);
    }

    var svg = d3
      .select(el)
      .append("svg")
      .attr("viewBox", "0 0 " + size + " " + size)
      .attr("role", "img");
    var g = svg.append("g").attr("transform", "translate(" + size / 2 + "," + size / 2 + ")");
    var arc = d3
      .arc()
      .startAngle(function (d) { return d.x0; })
      .endAngle(function (d) { return d.x1; })
      .innerRadius(function (d) { return d.y0; })
      .outerRadius(function (d) { return d.y1; })
      .padAngle(0.002)
      .padRadius(radius / 2);

    var nodes = root.descendants().filter(function (d) { return d.depth > 0; });
    var arcs = g.append("g")
      .selectAll("path")
      .data(nodes)
      .join("path")
      .attr("class", "sunburst-arc")
      .attr("d", arc)
      .attr("fill", arcColor)
      .attr("stroke", "#f4f2ec")
      .attr("stroke-width", 1);
    arcs.append("title").text(function (d) {
        return d.ancestors().reverse().slice(1).map(function (a) { return a.data.name; }).join(" → ") + ": " + d.value;
      });

    var labels = g.append("g")
      .selectAll("text")
      .data(nodes)
      .join("text")
      .attr("class", "sunburst-label")
      .attr("transform", function (d) {
        var angle = (d.x0 + d.x1) / 2;
        var mid = (d.y0 + d.y1) / 2;
        return "rotate(" + (angle * 180 / Math.PI - 90) + ") translate(" + mid + ",0)" +
          (angle >= Math.PI ? " rotate(180)" : "");
      })
      .attr("text-anchor", function (d) { return (d.x0 + d.x1) / 2 >= Math.PI ? "end" : "start"; })
      .attr("font-family", "Geist, Noto Sans TC, sans-serif")
      .attr("font-size", function (d) {
        var base = opts.fontSize || 12;
        return d.depth === 1 ? base : d.depth === 2 ? Math.max(7, base - 2) : Math.max(6, base - 4);
      })
      .attr("font-weight", 600)
      .attr("fill", "#101512")
      .attr("stroke", "#f4f2ec")
      .attr("stroke-width", 2)
      .attr("paint-order", "stroke")
      .attr("pointer-events", "none")
      .text(function (d) { return d.data.name; });

    g.append("text")
      .attr("text-anchor", "middle")
      .attr("dy", "0.35em")
      .attr("font-family", "Geist, Noto Sans TC, sans-serif")
      .attr("font-size", 12)
      .attr("font-weight", 700)
      .attr("fill", "#101512")
      .text("ROOT");

    function isRelated(a, b) {
      return a === b || a.ancestors().indexOf(b) !== -1 || b.ancestors().indexOf(a) !== -1;
    }
    arcs.on("mouseover", function (event, d) {
      d3.select(el).selectAll(".sunburst-arc").transition().duration(120).attr("opacity", function (x) {
        return isRelated(d, x) ? 1 : 0.15;
      });
      d3.select(el).selectAll(".sunburst-label").transition().duration(120).attr("opacity", function (x) {
        return isRelated(d, x) ? 1 : 0.15;
      });
    }).on("mouseout", function () {
      d3.select(el).selectAll(".sunburst-arc, .sunburst-label").transition().duration(120).attr("opacity", 1);
    });
  }

  function roadChordPageLegacy(el, rows, opts) {
    clear(el);
    var minCount = opts.minCount || 1;
    var maxZh = opts.maxZh || 5;
    var enTotals = App.sortedEntries(App.countBy(rows, "road_term_en"));
    if (opts.mode === "random") {
      var seed = opts.seed || 42;
      enTotals.sort(function (a, b) {
        var ah = (seed * 9301 + a[0].charCodeAt(0) * 49297 + (a[0].charCodeAt(1) || 0) * 233) % 233280;
        var bh = (seed * 9301 + b[0].charCodeAt(0) * 49297 + (b[0].charCodeAt(1) || 0) * 233) % 233280;
        return ah - bh;
      });
    }
    var topN = opts.topN === "all" || !opts.topN ? enTotals.length : Number(opts.topN);
    var selectedEn = enTotals.slice(0, topN);
    var enVals = selectedEn.map(function (d) { return d[0]; });
    var zhTotals = new Map();
    var links = [];
    selectedEn.forEach(function (entry) {
      var zhMap = d3.rollup(
        rows.filter(function (r) { return r.road_term_en === entry[0]; }),
        function (v) { return v.length; },
        function (r) { return r.road_term_zh; }
      );
      Array.from(zhMap.entries())
        .filter(function (d) { return d[1] >= minCount; })
        .sort(function (a, b) { return b[1] - a[1]; })
        .slice(0, maxZh)
        .forEach(function (d) {
          links.push({ en: entry[0], zh: d[0], count: d[1] });
          zhTotals.set(d[0], (zhTotals.get(d[0]) || 0) + d[1]);
        });
    });
    var zhVals = App.sortedEntries(zhTotals).map(function (d) { return d[0]; });
    var names = enVals.concat(zhVals);
    if (!names.length) return emptyNote(el);

    var matrix = names.map(function () { return names.map(function () { return 0; }); });
    links.forEach(function (l) {
      var i = enVals.indexOf(l.en);
      var j = zhVals.indexOf(l.zh);
      if (i === -1 || j === -1) return;
      matrix[i][enVals.length + j] += l.count;
      matrix[enVals.length + j][i] += l.count;
    });

    var palette = ["#146b46", "#0c4a2f", "#c73e3a", "#6e7b75", "#b68a25", "#2f6f5e", "#8c5b3b", "#1f5f8b"];
    function color(name) {
      var hash = 0;
      String(name).split("").forEach(function (ch) {
        hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
      });
      return palette[hash % palette.length];
    }

    var availableW = el.clientWidth || 800;
    var availableH = el.clientHeight || 800;
    var size = Math.max(360, Math.min(availableW, availableH));
    var radius = size / 2 - 52;
    var svg = d3.select(el)
      .append("svg")
      .attr("viewBox", "0 0 " + size + " " + size)
      .attr("role", "img");
    var g = svg.append("g").attr("transform", "translate(" + size / 2 + "," + size / 2 + ")");
    var layout = d3.chord().padAngle(0.025);
    var chords = layout(matrix);
    var arc = d3.arc().innerRadius(radius - 14).outerRadius(radius);
    var ribbon = d3.ribbon().radius(radius - 14);

    var defs = svg.append("defs");
    chords.forEach(function (d, index) {
      d.gradientId = "chord-gradient-" + index;
      var grad = defs.append("linearGradient")
        .attr("id", d.gradientId)
        .attr("x1", "0%").attr("x2", "100%")
        .attr("y1", "0%").attr("y2", "0%");
      grad.append("stop").attr("offset", "0%").attr("stop-color", color(names[d.source.index]));
      grad.append("stop").attr("offset", "100%").attr("stop-color", color(names[d.target.index]));
    });

    var ribbons = g.append("g")
      .selectAll("path")
      .data(chords)
      .join("path")
      .attr("class", "chord-ribbon")
      .attr("d", ribbon)
      .attr("fill", function (d) { return "url(#" + d.gradientId + ")"; })
      .attr("fill-opacity", 0.55)
      .attr("stroke", "#f4f2ec")
      .attr("stroke-width", 0.5);
    ribbons.append("title").text(function (d) {
      return names[d.source.index] + " ↔ " + names[d.target.index] + ": " + d.source.value;
    });

    var arcs = g.append("g")
      .selectAll("g")
      .data(chords.groups)
      .join("g");
    arcs.append("path")
      .attr("class", "chord-arc")
      .attr("d", arc)
      .attr("fill", function (d) { return color(names[d.index]); })
      .attr("stroke", "#f4f2ec")
      .attr("stroke-width", 1);
    arcs.append("title").text(function (d) { return names[d.index] + ": " + d.value; });

    arcs.append("text")
      .attr("class", "chord-label")
      .each(function (d) { d.angle = (d.startAngle + d.endAngle) / 2; })
      .attr("dy", "0.35em")
      .attr("transform", function (d) {
        return "rotate(" + (d.angle * 180 / Math.PI - 90) + ") translate(" + (radius + 12) + ",0)" +
          (d.angle >= Math.PI ? " rotate(180)" : "");
      })
      .attr("text-anchor", function (d) { return d.angle >= Math.PI ? "end" : "start"; })
      .attr("font-family", "Geist, Noto Sans TC, sans-serif")
      .attr("font-size", 12)
      .attr("font-weight", 600)
      .attr("fill", "#101512")
      .attr("stroke", "#f4f2ec")
      .attr("stroke-width", 2)
      .attr("paint-order", "stroke")
      .attr("pointer-events", "none")
      .text(function (d) { return names[d.index]; });

    var popup = d3.select(el).append("div").attr("class", "chord-popup").style("display", "none");
    function showPopup(event, text) {
      var box = el.getBoundingClientRect();
      popup
        .style("display", "block")
        .style("left", (event.clientX - box.left + 12) + "px")
        .style("top", (event.clientY - box.top + 12) + "px")
        .text(text);
    }
    function resetHighlight() {
      d3.select(el).selectAll(".chord-ribbon").transition().duration(120).attr("fill-opacity", 0.55);
      d3.select(el).selectAll(".chord-arc, .chord-label").transition().duration(120).attr("opacity", 1);
      popup.style("display", "none");
    }
    function highlightRibbon(d) {
      d3.select(el).selectAll(".chord-ribbon").transition().duration(120).attr("fill-opacity", function (x) {
        return x === d ? 0.9 : 0.08;
      });
      d3.select(el).selectAll(".chord-arc").transition().duration(120).attr("opacity", function (x) {
        return x.index === d.source.index || x.index === d.target.index ? 1 : 0.18;
      });
      d3.select(el).selectAll(".chord-label").transition().duration(120).attr("opacity", function (x) {
        return x.index === d.source.index || x.index === d.target.index ? 1 : 0.18;
      });
    }
    function highlightArc(d) {
      d3.select(el).selectAll(".chord-ribbon").transition().duration(120).attr("fill-opacity", function (x) {
        return x.source.index === d.index || x.target.index === d.index ? 0.9 : 0.08;
      });
      d3.select(el).selectAll(".chord-arc").transition().duration(120).attr("opacity", function (x) {
        return x.index === d.index ? 1 : 0.18;
      });
      d3.select(el).selectAll(".chord-label").transition().duration(120).attr("opacity", function (x) {
        return x.index === d.index ? 1 : 0.18;
      });
    }

    ribbons
      .on("mouseover", function (event, d) {
        highlightRibbon(d);
        showPopup(event, names[d.source.index] + " ↔ " + names[d.target.index] + ": " + d.source.value);
      })
      .on("mousemove", function (event, d) {
        showPopup(event, names[d.source.index] + " ↔ " + names[d.target.index] + ": " + d.source.value);
      })
      .on("mouseout", resetHighlight);
    arcs.select("path")
      .on("mouseover", function (event, d) {
        highlightArc(d);
        showPopup(event, names[d.index] + ": " + d.value);
      })
      .on("mousemove", function (event, d) {
        showPopup(event, names[d.index] + ": " + d.value);
      })
      .on("mouseout", resetHighlight);
  }

  function roadChordPage(el, rows, opts) {
    clear(el);
    var minCount = opts.minCount || 1;
    var maxZh = opts.maxZh || 5;
    var enTotals = App.sortedEntries(App.countBy(rows, "road_term_en"));
    if (opts.mode === "random") {
      var seed = opts.seed || 42;
      enTotals.sort(function (a, b) {
        var ah = (seed * 9301 + a[0].charCodeAt(0) * 49297 + (a[0].charCodeAt(1) || 0) * 233) % 233280;
        var bh = (seed * 9301 + b[0].charCodeAt(0) * 49297 + (b[0].charCodeAt(1) || 0) * 233) % 233280;
        return ah - bh;
      });
    }
    var topN = opts.topN === "all" || !opts.topN ? enTotals.length : Number(opts.topN);
    var selectedEn = enTotals.slice(0, topN);
    var links = [];
    var zhTotals = new Map();
    var enValues = new Map();
    selectedEn.forEach(function (entry) {
      var zhMap = d3.rollup(
        rows.filter(function (r) { return r.road_term_en === entry[0]; }),
        function (v) { return v.length; },
        function (r) { return r.road_term_zh; }
      );
      var localLinks = Array.from(zhMap.entries())
        .filter(function (d) { return d[1] >= minCount; })
        .sort(function (a, b) { return b[1] - a[1]; })
        .slice(0, maxZh);
      var total = d3.sum(localLinks, function (d) { return d[1]; });
      enValues.set(entry[0], total);
      localLinks.forEach(function (d) {
        links.push({ source: entry[0], target: d[0], value: d[1] });
        zhTotals.set(d[0], (zhTotals.get(d[0]) || 0) + d[1]);
      });
    });
    var enVals = Array.from(enValues.keys());
    var zhVals = App.sortedEntries(zhTotals).map(function (d) { return d[0]; });
    var nodes = enVals.map(function (name) {
      return { id: name, name: name, category: "en", value: enValues.get(name) || 1 };
    }).concat(zhVals.map(function (name) {
      return { id: name, name: name, category: "zh", value: zhTotals.get(name) || 1 };
    }));
    if (!nodes.length) return emptyNote(el);

    var availableW = el.clientWidth || 800;
    var availableH = el.clientHeight || 800;
    var size = Math.max(360, Math.min(availableW, availableH));
    var center = size / 2;
    var radius = size * 0.36;
    var maxValue = d3.max(nodes, function (d) { return d.value; }) || 1;
    var nodeRadius = d3.scaleSqrt().domain([1, maxValue]).range([10, 36]);
    var linkWidth = d3.scaleSqrt().domain([1, maxValue]).range([1, 5]);
    var nodeColors = { en: "#146b46", zh: "#c73e3a" };
    var nodeMap = new Map();
    nodes.forEach(function (node, index) {
      var angle = (index / nodes.length) * 2 * Math.PI - Math.PI / 2;
      node.angle = angle;
      node.x = center + radius * Math.cos(angle);
      node.y = center + radius * Math.sin(angle);
      nodeMap.set(node.id, node);
    });

    var svg = d3.select(el)
      .append("svg")
      .attr("viewBox", "0 0 " + size + " " + size)
      .attr("role", "img");

    var linkPaths = svg.append("g")
      .selectAll("path")
      .data(links)
      .join("path")
      .attr("class", "chord-graph-link")
      .attr("fill", "none")
      .attr("stroke", function (d) {
        return nodeColors[(nodeMap.get(d.source) || {}).category] || "#6e7b75";
      })
      .attr("stroke-opacity", 0.4)
      .attr("stroke-width", function (d) { return linkWidth(d.value); })
      .attr("d", function (d) {
        var s = nodeMap.get(d.source);
        var t = nodeMap.get(d.target);
        var mx = (s.x + t.x) / 2;
        var my = (s.y + t.y) / 2;
        var dx = t.x - s.x;
        var dy = t.y - s.y;
        var cx = mx - dy * 0.3;
        var cy = my + dx * 0.3;
        return "M" + s.x + "," + s.y + " Q" + cx + "," + cy + " " + t.x + "," + t.y;
      });
    linkPaths.append("title").text(function (d) { return d.source + " ↔ " + d.target + ": " + d.value; });

    var nodeGroups = svg.append("g")
      .selectAll("g")
      .data(nodes)
      .join("g")
      .attr("transform", function (d) { return "translate(" + d.x + "," + d.y + ")"; });
    nodeGroups.append("circle")
      .attr("class", "chord-graph-node")
      .attr("r", function (d) { return nodeRadius(d.value); })
      .attr("fill", function (d) { return nodeColors[d.category]; })
      .attr("stroke", "#f4f2ec")
      .attr("stroke-width", 2);
    nodeGroups.append("title").text(function (d) { return d.name + ": " + d.value; });

    var labelLayer = svg.append("g").attr("transform", "translate(" + center + "," + center + ")");
    labelLayer.selectAll("text")
      .data(nodes)
      .join("text")
      .attr("class", "chord-graph-label")
      .attr("dy", "0.35em")
      .attr("transform", function (d) {
        var deg = d.angle * 180 / Math.PI;
        var away = radius + nodeRadius(d.value) + 10;
        return "rotate(" + deg + ") translate(" + away + ",0)" +
          (Math.cos(d.angle) < 0 ? " rotate(180)" : "");
      })
      .attr("text-anchor", function (d) { return Math.cos(d.angle) >= 0 ? "start" : "end"; })
      .attr("font-family", "Geist, Noto Sans TC, sans-serif")
      .attr("font-size", 12)
      .attr("font-weight", 600)
      .attr("fill", "#101512")
      .attr("stroke", "#f4f2ec")
      .attr("stroke-width", 3)
      .attr("paint-order", "stroke")
      .attr("pointer-events", "none")
      .text(function (d) { return d.name; });

    var popup = d3.select(el).append("div").attr("class", "chord-popup").style("display", "none");
    function showPopup(event, text) {
      var box = el.getBoundingClientRect();
      popup.style("display", "block")
        .style("left", (event.clientX - box.left + 12) + "px")
        .style("top", (event.clientY - box.top + 12) + "px")
        .text(text);
    }
    function resetHighlight() {
      d3.select(el).selectAll(".chord-graph-link").transition().duration(120).attr("stroke-opacity", 0.4);
      d3.select(el).selectAll(".chord-graph-node, .chord-graph-label").transition().duration(120).attr("opacity", 1);
      popup.style("display", "none");
    }
    function highlightLink(d) {
      d3.select(el).selectAll(".chord-graph-link").transition().duration(120).attr("stroke-opacity", function (x) {
        return x === d ? 0.95 : 0.06;
      });
      d3.select(el).selectAll(".chord-graph-node").transition().duration(120).attr("opacity", function (x) {
        return x.id === d.source || x.id === d.target ? 1 : 0.15;
      });
      d3.select(el).selectAll(".chord-graph-label").transition().duration(120).attr("opacity", function (x) {
        return x.id === d.source || x.id === d.target ? 1 : 0.15;
      });
    }
    function highlightNode(d) {
      d3.select(el).selectAll(".chord-graph-link").transition().duration(120).attr("stroke-opacity", function (x) {
        return x.source === d.id || x.target === d.id ? 0.95 : 0.06;
      });
      d3.select(el).selectAll(".chord-graph-node").transition().duration(120).attr("opacity", function (x) {
        return x.id === d.id || links.some(function (l) {
          return (l.source === d.id && l.target === x.id) || (l.target === d.id && l.source === x.id);
        }) ? 1 : 0.15;
      });
      d3.select(el).selectAll(".chord-graph-label").transition().duration(120).attr("opacity", function (x) {
        return x.id === d.id || links.some(function (l) {
          return (l.source === d.id && l.target === x.id) || (l.target === d.id && l.source === x.id);
        }) ? 1 : 0.15;
      });
    }

    linkPaths
      .on("mouseover", function (event, d) {
        highlightLink(d);
        showPopup(event, d.source + " ↔ " + d.target + ": " + d.value);
      })
      .on("mousemove", function (event, d) {
        showPopup(event, d.source + " ↔ " + d.target + ": " + d.value);
      })
      .on("mouseout", resetHighlight);
    nodeGroups
      .on("mouseover", function (event, d) {
        highlightNode(d);
        showPopup(event, d.name + ": " + d.value);
      })
      .on("mousemove", function (event, d) {
        showPopup(event, d.name + ": " + d.value);
      })
      .on("mouseout", resetHighlight);
  }

  window.Charts = {
    heatmap: heatmap,
    treemap: treemap,
    chord: chord,
    sankey: sankey,
    network: network,
    sunburst: sunburst,
    wordcloud: wordcloud,
    roadNetwork: roadNetwork,
    roadChordPage: roadChordPage,
    roadSankey: roadSankey,
    roadSankeyPage: roadSankeyPage,
    roadSankey3: roadSankey3,
    roadSunburst3: roadSunburst3,
    roadSunburst: roadSunburst,
    roadTreemap: roadTreemap,
  };
})();
