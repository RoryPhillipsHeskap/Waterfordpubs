/* Sample C illustrations: bold blocks, scarf stripes and big letters. Navy, blue and white only. */
function pintArt(n) {
  var b = ""; for (var i = 0; i < 6; i++) b += '<circle class="bub" style="--i:' + i + '" cx="' + (36 + i * 10) + '" cy="' + (150 - (i % 3) * 8) + '" r="2" fill="#fff"/>';
  return '<svg class="pint" viewBox="0 0 120 170" role="img" aria-label="' + n + ' on"><defs><clipPath id="gl"><path d="M20 12H100L91 158H29Z"/></clipPath></defs>' +
    '<g clip-path="url(#gl)"><rect class="stout" x="0" y="34" width="120" height="130" fill="#0b2147"/><rect class="head" x="0" y="10" width="120" height="26" fill="#fff"/>' + b + "</g>" +
    '<path d="M20 12H100L91 158H29Z" fill="none" stroke="#fff" stroke-width="5" stroke-linejoin="round"/>' +
    '<text x="60" y="112" text-anchor="middle" font-size="50">' + n + '</text><text x="60" y="134" text-anchor="middle" font-size="13" letter-spacing="1">ON</text></svg>';
}
function blockArt(p) {
  var h = WP.hash(p.n), N = "#0b2147", B = "#1f6fe5", W = "#ffffff", pal = [[B, W, N], [N, W, B], [W, N, B], [B, N, W], [N, B, W]][h % 5];
  var words = p.n.replace(/^The /, "").replace(/[^A-Za-z0-9 ]/g, "").split(/\s+/), ini = (words[0] || "W").charAt(0).toUpperCase(), k = (h >> 5) % 4, s, i;
  s = '<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Illustration for ' + WP.esc(p.n) + '"><rect width="400" height="300" fill="' + pal[0] + '"/>';
  if (k === 0) for (i = 0; i < 8; i++) s += '<rect x="' + (i * 52) + '" y="220" width="26" height="80" fill="' + pal[2] + '"/>';
  if (k === 1) s += '<circle cx="320" cy="70" r="120" fill="' + pal[2] + '"/>';
  if (k === 2) for (i = 0; i < 7; i++) s += '<path d="M' + (180 + i * 46) + " -10L" + (60 + i * 46) + ' 310" stroke="' + pal[2] + '" stroke-width="22"/>';
  if (k === 3) s += '<rect x="0" y="0" width="400" height="74" fill="' + pal[2] + '"/><rect x="0" y="226" width="400" height="74" fill="' + pal[2] + '"/>';
  s += '<text x="' + (k === 1 ? 34 : 200) + '" y="262" text-anchor="' + (k === 1 ? "start" : "middle") + '" font-size="300" fill="' + pal[1] + '" letter-spacing="-10">' + WP.esc(ini) + "</text></svg>";
  return s + (p.img ? '<img src="' + WP.esc(p.img) + '" alt="' + WP.esc(p.n) + '" loading="lazy" onerror="this.remove()">' : "");
}
