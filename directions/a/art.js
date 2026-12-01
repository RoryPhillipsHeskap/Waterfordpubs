/* Sample A illustration: every pub gets its own painted sign, generated from its name. Navy, blue and white only. */
function signArt(p) {
  var h = WP.hash(p.n), N = "#0b2147", B = "#1f6fe5", L = "#cfe0ff", W = "#ffffff";
  var pal = [[N, B], [B, N], [B, W], [N, L], [L, B]][h % 5], bg = pal[0], fg = pal[1];
  var words = p.n.replace(/^The /, "").replace(/[^A-Za-z0-9& ]/g, "").split(/\s+/).filter(function (w) { return !/^(bar|and|on|the|of|&)$/i.test(w); });
  var ini = (words.length > 1 ? words[0][0] + words[1][0] : (words[0] || p.n).slice(0, 2)).toUpperCase();
  var s = '<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Illustrated sign for ' + WP.esc(p.n) + '"><rect width="400" height="300" fill="' + bg + '"/>';
  var k = (h >> 4) % 5, i;
  if (k === 0) for (i = 0; i < 10; i++) s += '<rect x="' + (i * 44 - 10) + '" y="0" width="22" height="300" fill="' + fg + '"/>';
  if (k === 1) for (i = -6; i < 14; i++) s += '<path d="M' + (i * 44) + ' 320 L' + (i * 44 + 300) + ' -20" stroke="' + fg + '" stroke-width="18"/>';
  if (k === 2) for (i = 9; i > 0; i--) s += '<circle cx="200" cy="150" r="' + (i * 30) + '" fill="' + (i % 2 ? fg : bg) + '"/>';
  if (k === 3) for (i = 0; i < 18; i++) { var a = i * Math.PI / 9, b = a + Math.PI / 18; s += '<path d="M200 150 L' + (200 + 400 * Math.cos(a)) + " " + (150 + 400 * Math.sin(a)) + " L" + (200 + 400 * Math.cos(b)) + " " + (150 + 400 * Math.sin(b)) + 'Z" fill="' + fg + '"/>'; }
  if (k === 4) for (i = 0; i < 9; i++) s += '<path d="M-20 ' + (i * 38 + 6) + ' q35 -22 70 0 t70 0 t70 0 t70 0 t70 0 t70 0 t70 0" fill="none" stroke="' + fg + '" stroke-width="11"/>';
  var sh = (h >> 8) % 3, plate = bg === W || bg === L ? N : W, ink = plate === W ? N : W;
  s += '<g class="plate">';
  s += sh === 0 ? '<circle cx="200" cy="150" r="96" fill="' + plate + '" stroke="' + ink + '" stroke-width="6"/><circle cx="200" cy="150" r="82" fill="none" stroke="' + ink + '" stroke-width="2"/>'
    : sh === 1 ? '<path d="M112 62h176v96c0 52-44 78-88 92-44-14-88-40-88-92z" fill="' + plate + '" stroke="' + ink + '" stroke-width="6"/>'
      : '<rect x="96" y="76" width="208" height="148" fill="' + plate + '" stroke="' + ink + '" stroke-width="6"/><rect x="108" y="88" width="184" height="124" fill="none" stroke="' + ink + '" stroke-width="2"/>';
  s += '<text x="200" y="' + (sh === 1 ? 172 : 184) + '" text-anchor="middle" font-family="Archivo,Arial Narrow,sans-serif" font-stretch="62%" font-weight="900" font-size="' + (ini.length > 1 ? 104 : 120) + '" fill="' + ink + '">' + WP.esc(ini) + "</text></g></svg>";
  return s + (p.img ? '<img src="' + WP.esc(p.img) + '" alt="' + WP.esc(p.n) + '" loading="lazy" onerror="this.remove()">' : "");
}
