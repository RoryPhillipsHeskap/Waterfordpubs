/* Sample B illustrations: everything is one continuous pen line. Navy, blue and white only. */

/* The quay at night: Rice Bridge, the Clock Tower, Reginald's Tower and a longship on the Suir. */
function quayArt() {
  var r = WP.rng(11), s = "", i = 0, x, lit = "";
  function d(p, extra) { s += '<path class="d" pathLength="1" style="--i:' + (i++) + '" d="' + p + '"' + (extra || "") + "/>"; }
  function block(x0, x1) {
    for (x = x0; x < x1;) {
      var w = Math.min(44 + Math.round(r() * 40), x1 - x), h = 70 + Math.round(r() * 70), y = 300 - h, roof = r();
      d("M" + x + " 300V" + y + (roof > .6 ? "l" + w / 2 + " -20l" + w / 2 + " 20" : roof > .3 ? "h" + w : "v-6h" + w + "v6") + "V300");
      if (roof > .75) d("M" + (x + w - 14) + " " + (y - 8) + "v-16h8v20");
      for (var wy = y + 14; wy < 268; wy += 26) for (var wx = x + 9; wx < x + w - 14; wx += 19) { if (r() > .45) lit += '<rect x="' + wx + '" y="' + wy + '" width="8" height="13"/>'; else s += '<rect class="w" x="' + wx + '" y="' + wy + '" width="8" height="13"/>'; }
      s += '<path class="w" d="M' + (x + 6) + " 278h" + (w - 12) + '"/>'; x += w;
    }
  }
  /* Rice Bridge */
  d("M-10 262H330"); d("M-10 256H330"); for (x = 30; x < 330; x += 100) d("M" + x + " 300q50 -36 100 0"); for (x = 20; x < 330; x += 50) d("M" + x + " 256v-22m-5 0h10");
  block(340, 580);
  /* Clock Tower */
  d("M584 300V214h34v86"); d("M589 214v-46h24v46"); d("M589 168l12 -52l12 52"); d("M601 116v-14"); s += '<circle class="d" pathLength="1" style="--i:' + (i++) + '" cx="601" cy="190" r="8"/><path class="w" d="M601 190v-5m0 5l4 2"/>';
  block(622, 742);
  /* Reginald's Tower */
  d("M760 300V196h92v104"); d("M752 196l54 -62l54 62z"); d("M760 226q46 10 92 0"); d("M760 262q46 10 92 0"); d("M797 300v-22a9 9 0 0 1 18 0v22"); s += '<path class="w" d="M782 212v10m48 -10v10m-24 28v10"/>';
  /* Longship */
  d("M884 338q52 26 112 0"); d("M884 338q-10 -12 0 -24"); d("M996 338q12 -12 2 -28"); d("M940 348V286"); d("M916 296h48"); s += '<g class="w"><circle cx="904" cy="341" r="4"/><circle cx="918" cy="345" r="4"/><circle cx="932" cy="347" r="4"/><circle cx="948" cy="347" r="4"/><circle cx="962" cy="345" r="4"/><circle cx="976" cy="341" r="4"/></g>';
  block(1016, 1210);
  d("M330 300H1210");
  var waves = ""; for (var k = 0; k < 3; k++) { var p = "M-40 " + (352 + k * 22); for (x = 0; x < 22; x++) p += "q15 -9 30 0t30 0"; waves += '<path class="wave" style="--k:' + k + '" d="' + p + '"/>'; }
  var stars = ""; for (k = 0; k < 26; k++) stars += '<circle cx="' + Math.round(r() * 1200) + '" cy="' + Math.round(r() * 150) + '" r="' + (r() * 1.2 + .5).toFixed(1) + '"/>';
  return '<svg viewBox="0 0 1200 420" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><g class="stars">' + stars + '</g><path class="moon" d="M1068 46a34 34 0 1 0 30 50a28 28 0 0 1 -30 -50z"/><g class="lit">' + lit + "</g><g class=\"ink\">" + s + "</g>" + waves + "</svg>";
}

/* Every pub gets its own hand-drawn shopfront, with its name over the door. */
function frontArt(p) {
  var r = WP.rng(WP.hash(p.n)), bw = 216 + Math.round(r() * 90), x0 = (400 - bw) / 2, g = 262, fh = 92, st = r() > .45 ? 2 : 1, uh = 58, top = g - fh - uh * st, s = "", lit = "", i, n;
  var name = p.n.replace(/^The /, "").toUpperCase(), fs = Math.min(20, (bw - 36) / (name.length * 0.66));
  s += '<path d="M-10 ' + g + "H410M" + (x0 - 70) + " " + g + "V" + (top + 26) + "h70M" + (x0 + bw) + " " + (top + 40) + "h80V" + g + '" opacity=".45"/>';
  s += '<path d="M' + x0 + " " + g + "V" + top + "H" + (x0 + bw) + "V" + g + '"/>';
  var roof = Math.floor(r() * 3);
  s += roof === 0 ? '<path d="M' + (x0 - 6) + " " + top + "h" + (bw + 12) + "M" + (x0 - 6) + " " + (top - 7) + "h" + (bw + 12) + "v7M" + (x0 - 6) + " " + (top - 7) + 'v7"/>'
    : roof === 1 ? '<path d="M' + (x0 - 8) + " " + top + "L" + (x0 + bw / 2) + " " + (top - 44) + "L" + (x0 + bw + 8) + " " + top + '"/>'
      : '<path d="M' + (x0 - 6) + " " + top + "l22 -30h" + (bw - 32) + "l22 30M" + (x0 + 34) + " " + (top - 30) + "v-18h16v18M" + (x0 + bw - 52) + " " + (top - 30) + 'v-18h16v18"/>';
  n = 2 + Math.floor(r() * 3);
  for (var f = 0; f < st; f++) for (i = 0; i < n; i++) {
    var ww = 26, wh = 38, wx = x0 + (bw / n) * (i + .5) - ww / 2, wy = top + 12 + f * uh;
    if (r() > .5) lit += '<rect x="' + wx + '" y="' + wy + '" width="' + ww + '" height="' + wh + '"/>';
    s += '<path d="M' + wx + " " + wy + "h" + ww + "v" + wh + "h-" + ww + "zM" + wx + " " + (wy + wh / 2) + "h" + ww + "M" + (wx + ww / 2) + " " + wy + "v" + wh + "M" + (wx - 3) + " " + (wy + wh + 3) + "h" + (ww + 6) + '"/>';
  }
  var fy = g - fh;
  s += '<path d="M' + (x0 + 6) + " " + fy + "h" + (bw - 12) + "v28h-" + (bw - 12) + "zM" + (x0 + 2) + " " + (fy - 5) + "h" + (bw - 4) + '"/>';
  s += '<text x="200" y="' + (fy + 14 + fs * .36) + '" text-anchor="middle" font-size="' + fs.toFixed(1) + '" textLength="' + Math.min(bw - 36, name.length * fs * .66).toFixed(0) + '" lengthAdjust="spacingAndGlyphs">' + WP.esc(name) + "</text>";
  var door = Math.floor(r() * 3), dw = 34, dx = door === 0 ? x0 + 18 : door === 1 ? 200 - dw / 2 : x0 + bw - 18 - dw, dy = fy + 36;
  s += '<path d="M' + dx + " " + g + "V" + (dy + 12) + "h" + dw + "V" + g + "M" + dx + " " + (dy + 12) + "a" + dw / 2 + " 12 0 0 1 " + dw + " 0M" + (dx + dw / 2) + " " + (dy + 12) + "V" + g + '"/><circle cx="' + (dx + dw / 2 + 5) + '" cy="' + (g - 30) + '" r="1.6"/>';
  var spans = door === 1 ? [[x0 + 16, dx - 12], [dx + dw + 12, x0 + bw - 16]] : door === 0 ? [[dx + dw + 14, x0 + bw - 16]] : [[x0 + 16, dx - 14]];
  spans.forEach(function (sp) { var w = sp[1] - sp[0], panes = Math.max(2, Math.round(w / 38)); lit += '<rect x="' + sp[0] + '" y="' + dy + '" width="' + w + '" height="' + (g - dy - 20) + '"/>';
    s += '<path d="M' + sp[0] + " " + dy + "h" + w + "v" + (g - dy - 20) + "h-" + w + "z"; for (i = 1; i < panes; i++) s += "M" + (sp[0] + w / panes * i) + " " + dy + "v" + (g - dy - 20); s += "M" + (sp[0] - 3) + " " + (g - 16) + "h" + (w + 6) + '"/>'; });
  for (i = 0; i < 2; i++) { var lx = x0 + 30 + i * (bw - 60); s += '<path d="M' + lx + " " + (fy - 5) + "v-10m-5 0h10l-2 -9h-6z" + '"/>'; }
  if (r() > .4) { var sx = r() > .5 ? x0 - 2 : x0 + bw + 2, dir = sx < 200 ? -1 : 1; s += '<path d="M' + sx + " " + (top + 30) + "h" + (dir * 34) + "M" + (sx + dir * 26) + " " + (top + 30) + "v8m-12 0h24v26h-24z" + '"/><circle cx="' + (sx + dir * 26) + '" cy="' + (top + 51) + '" r="6"/>'; }
  if (r() > .5) s += '<path d="M' + (x0 - 40) + " " + g + "v-24q10 -5 20 0v24M" + (x0 - 40) + " " + (g - 16) + "h20M" + (x0 - 40) + " " + (g - 8) + 'h20"/>';
  return '<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Line drawing of ' + WP.esc(p.n) + '"><g class="lit">' + lit + '</g><g class="ink">' + s.replace(/<path d=/g, '<path pathLength="1" d=') + "</g></svg>" +
    (p.img ? '<img src="' + WP.esc(p.img) + '" alt="' + WP.esc(p.n) + '" loading="lazy" onerror="this.remove()">' : "");
}

var ICON = {
  music: "M9 18V5l10-2v13M9 18a3 3 0 1 1-6 0a3 3 0 0 1 6 0zM19 16a3 3 0 1 1-6 0a3 3 0 0 1 6 0z",
  sport: "M21 12a9 9 0 1 1-18 0a9 9 0 0 1 18 0zM12 7.5l4 3-1.5 4.5h-5L8 10.500zM12 3v4.500M16 10.500l4.500-1.500M14.500 15l2.500 4M9.500 15L7 19M8 10.500L3.500 9",
  food: "M7 3v18M4.500 3v5a2.500 2.500 0 0 0 5 0V3M17 21v-8c-2.500-1-3-6 0-10v10",
  pool: "M12 6a2.500 2.500 0 1 1 0 .01zM8.500 12a2.500 2.500 0 1 1 0 .01zM15.500 12a2.500 2.500 0 1 1 0 .01zM3 21L10 16",
  trad: "M20 12a8 8 0 1 1-16 0a8 8 0 0 1 16 0zM17 12a5 5 0 1 1-10 0a5 5 0 0 1 10 0zM15 15l6 6",
  quiz: "M4 5h16v11H11l-4 4v-4H4zM10 8.500a2 2 0 1 1 3 1.700c-.700.400-1 .800-1 1.500M12 13.500v.01",
  late: "M19 14.500A8 8 0 0 1 9.500 5a7 7 0 1 0 9.500 9.500zM17 4v4M15 6h4",
  quiet: "M7 3h10l-1.300 18H8.300zM7.400 8h9.200M18 9h1.500a2 2 0 0 1 0 6H17.500"
};
function icon(k) { return '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="' + ICON[k] + '"/></svg>'; }
