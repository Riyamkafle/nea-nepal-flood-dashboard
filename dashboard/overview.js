(function () {
  'use strict';
  var App = window.App, D = App.D, esc = App.esc, fmt = App.fmt, badge = App.badge, K = window.NEA_CALC;
  var sel = null, ORDER = ['Rasuwa', 'Nuwakot', 'Gorkha'];
  var RQ = document.querySelector('#page-overview .rq'), BN = document.querySelector('#page-overview .banner');
  function uniq(a) { return a.filter(function (x, i) { return x !== null && x !== undefined && a.indexOf(x) === i; }); }
  function num(id) { return String(id).replace(/^PRJ-0*/, '').replace(/^TA-0*/, 'T'); }
  function row(k, v) { return '<tr><th>' + k + '</th><td>' + v + '</td></tr>'; }
  function src(ids) { return uniq(ids).map(function (s) { return App.srcLink(s); }).join(', ') || 'none recorded'; }
  function detail(L, E) {
    if (!sel) return '<p class="empty">Select a project on the map, or a project or grid asset in the schematic below, to see its recorded details.</p>';
    if (sel.kind === 'p') {
      var p = D.projects.filter(function (x) { return x.project_id === sel.id; })[0];
      var rows = L.filter(function (r) { return r.project_id === p.project_id; });
      var ev = uniq(rows.filter(function (r) { return r.affected_mw !== null; }).map(function (r) { return r.event_id + ': ' + fmt(r.affected_mw, 2) + ' MW listed'; }));
      var cond = uniq(rows.map(function (r) { return r.physical_condition; }));
      var dates = uniq(rows.map(function (r) { return r.status_date; })).sort();
      var cap = p.capacity_mw !== null && p.capacity_mw !== undefined ? fmt(p.capacity_mw, 2) + ' MW <span class="cap">installed or licensed, not unavailable MW</span>' : 'not recorded';
      var evid = !rows.length ? badge('no status entry', 'unv') : rows.every(function (r) { return r.verified === 'No'; }) ? badge('not verified', 'unv') : badge('partly verified', 'prov');
      return '<h4>' + esc(p.project_name) + '</h4><table class="kv">' + row('Category', esc(p.asset_type || 'not stated')) + row('District', esc(p.district || 'not stated')) +
        row('Phase before flood', esc((p.pre_flood_phase || 'unknown').replace(/_/g, ' '))) + row('Capacity', cap) + row('Listed in events', ev.length ? esc(ev.join('; ')) : 'none') +
        row('Reported condition', cond.length ? esc(cond.join(', ')) : 'not stated') + row('Source', src(rows.map(function (r) { return r.source_id; }))) +
        row('Reporting date', dates.length ? esc(dates[dates.length - 1]) : 'not stated') + row('Evidence status', evid) +
        '</table><p><button class="lnk" data-pid="' + esc(p.project_id) + '">Open full record</button></p>';
    }
    var a = D.assets.filter(function (x) { return x.asset_id === sel.id; })[0];
    var ev2 = E.filter(function (e) { return e.asset_id === a.asset_id; });
    var names = uniq(ev2.map(function (e) { var p = D.projects.filter(function (x) { return x.project_id === e.project_id; })[0]; return p ? p.project_name : e.project_id; }));
    return '<h4>' + esc(a.asset_name) + '</h4><table class="kv">' + row('Category', esc(a.asset_type)) + row('Voltage', a.voltage_kv !== null ? fmt(a.voltage_kv, 0) + ' kV' : 'not recorded') +
      row('Capacity', a.capacity_mw !== null && a.capacity_mw !== undefined ? fmt(a.capacity_mw, 1) + ' MW' : 'not recorded') + row('Linked projects', names.length ? esc(names.join(', ')) : 'none recorded') +
      row('Source', src(ev2.map(function (e) { return e.source_id; }))) + row('Reported condition', 'not recorded') + row('Evidence status', badge('structure only, no damage status', 'stated')) + '</table>';
  }
  App.register('ov-body', function (root, st) {
    var P = D.projects, A = D.assets, E = D.evacuation, L = D.status_log;
    var inEv = {};
    L.forEach(function (r) { if (st.event === 'all' || r.event_id === st.event) inEv[r.project_id] = 1; });
    var linked = {};
    if (sel) { linked[sel.id] = 1; E.forEach(function (e) { if (sel.id === e.project_id || sel.id === e.asset_id) { linked[e.project_id] = 1; linked[e.asset_id] = 1; } }); }
    var lanes = uniq(P.map(function (p) { return p.district || '(not stated)'; })).sort(function (a, b) {
      var i = ORDER.indexOf(a), j = ORDER.indexOf(b); return (i < 0 ? 9 : i) - (j < 0 ? 9 : j) || (a < b ? -1 : 1); });
    var LW = 600 / lanes.length, pos = {}, apos = {}, cnt = {}, svg = '', nodes = '', edges = '';
    lanes.forEach(function (ln, li) {
      cnt[ln] = 0;
      svg += '<rect x="' + (20 + li * LW) + '" y="8" width="' + (LW - 8) + '" height="222" rx="6" class="lane"/><text x="' + (26 + li * LW) + '" y="26" class="lanet">' + esc((ln === '(not stated)' ? 'Not stated' : ln) + ', ' + (function (n) { return n + (n === 1 ? ' project' : ' projects'); })(P.filter(function (q) { return (q.district || '(not stated)') === ln; }).length)) + '</text>';
    });
    function dim(p) {
      var d = p.district || '(not stated)';
      return (st.event !== 'all' && !inEv[p.project_id]) || (st.phase !== 'all' && (p.pre_flood_phase || 'unknown') !== st.phase) || (st.district !== 'all' && d !== st.district);
    }
    P.forEach(function (p) {
      var ln = p.district || '(not stated)', li = lanes.indexOf(ln), i = cnt[ln]++;
      var x = 20 + li * LW + 36 + (i % 2) * 62, y = 62 + Math.floor(i / 2) * 36;
      pos[p.project_id] = [x, y];
      var ph = p.pre_flood_phase || 'unknown';
      nodes += '<g class="node ph-' + ph + (dim(p) ? ' dim' : '') + (sel && sel.id === p.project_id ? ' sel' : '') + (sel ? (linked[p.project_id] ? ' lk' : ' fade') : '') + '" tabindex="0" role="button" data-k="p" data-id="' + esc(p.project_id) + '" aria-label="' + esc(p.project_name) + '"><title>' + esc(p.project_name) + '</title><circle cx="' + x + '" cy="' + y + '" r="11"/><text x="' + x + '" y="' + (y + 3) + '" text-anchor="middle">' + num(p.project_id) + '</text></g>';
    });
    A.forEach(function (a, i) {
      var x = 34 + i * (572 / Math.max(1, A.length - 1)), y = 292;
      apos[a.asset_id] = [x, y];
      nodes += '<g class="node asset' + (sel && sel.id === a.asset_id ? ' sel' : '') + (sel ? (linked[a.asset_id] ? ' lk' : ' fade') : '') + '" tabindex="0" role="button" data-k="a" data-id="' + esc(a.asset_id) + '" aria-label="' + esc(a.asset_name) + '"><title>' + esc(a.asset_name) + '</title><rect x="' + (x - 12) + '" y="' + (y - 11) + '" width="24" height="22" rx="3"/><text x="' + x + '" y="' + (y + 3) + '" text-anchor="middle">' + num(a.asset_id) + '</text></g>';
    });
    E.forEach(function (e) {
      var p = pos[e.project_id], a = apos[e.asset_id]; if (!p || !a) return;
      var hi = sel && (sel.id === e.project_id || sel.id === e.asset_id);
      var x1 = p[0], y1 = p[1] + 11, x2 = a[0], y2 = a[1] - 11, my = (y1 + y2) / 2;
      edges += '<path class="edge' + (hi ? ' hi' : (sel ? ' off' : '')) + '" d="M' + x1 + ' ' + y1 + ' C' + x1 + ' ' + my + ' ' + x2 + ' ' + my + ' ' + x2 + ' ' + y2 + '"/>';
    });
    svg += '<rect x="20" y="244" width="592" height="92" rx="6" class="band"/><text x="30" y="326" class="lanec">Grid assets (T1 to T' + A.length + '): lines and substations</text><text x="602" y="326" text-anchor="end" class="lanec">Select a project or asset to trace its links.</text>';
    var diagram = '<svg viewBox="0 0 640 340" role="group" aria-label="Schematic of projects by district and grid assets">' + svg + edges + nodes + '</svg>';
    var ann = D.annual.slice().sort(function (a, b) { return b.fiscal_year - a.fiscal_year; })[0];
    var e2 = K.eventListedMw(L, 'EVT-002'), e4 = K.eventListedMw(L, 'EVT-004');
    function item(t, s, b) { return '<li><b>' + t + '</b><span>' + s + '</span></li>' + (b || ''); }
    var left = '<ul class="evid">' +
      item('Pre-flood system baseline', esc(App.fyLabel(ann.fiscal_year)) + ' (provisional): exports ' + fmt(ann.export_gwh, 0) + ' GWh (disputed), imports ' + fmt(ann.import_gwh, 0) + ' GWh.') +
      item('Reported asset damage', 'EVT-002: ' + e2.projects + ' projects, ' + fmt(e2.totalMw, 1) + ' MW listed by the ministry. EVT-004: ' + e4.projects + ' projects, ' + fmt(e4.totalMw, 2) + ' MW licensed capacity. Listed MW is not damaged MW. Events are not added.') +
      item('Observed generation and trade', 'None after 26 Aug 2026. The FY2025/26 report ends before the flood.') +
      item('Recovery constraints', 'Exportable power is not computed: not all four inputs are known for the same period.') +
      '</ul><a class="btn" href="#recovery">Open recovery evidence</a>';
    var legend = '<div class="legend"><span><i class="lg ph-operating"></i>operating project</span><span><i class="lg ph-under_construction"></i>under construction</span><span><i class="lg ph-unknown"></i>phase unknown</span><span><i class="lg asset"></i>grid asset</span><span><i class="lg line"></i>recorded evacuation link</span></div>';

    var MAPV = (function () {
      var M = window.NEA_MAP77;
      if (!M || !M.features || !M.features.length) { return { html: '<div class="warnbox">The district map data is not loaded, so the map cannot be shown.</div>' }; }
      var HI = ['Rasuwa', 'Nuwakot', 'Gorkha'], k = Math.cos(28.4 * Math.PI / 180), S = 100, b = M.bbox;
      function px(x) { return +((x - b[0]) * k * S).toFixed(1); }
      function py(y) { return +((b[3] - y) * S).toFixed(1); }
      var FW = +((b[2] - b[0]) * k * S).toFixed(0), FH = +((b[3] - b[1]) * S).toFixed(0);
      var cnt = {}, byD = {}, unplaced = 0;
      HI.forEach(function (n) { cnt[n] = 0; byD[n] = []; });
      P.slice().sort(function (a, c) { return String(a.project_id) < String(c.project_id) ? -1 : 1; }).forEach(function (p) {
        if (p.district && byD[p.district]) { byD[p.district].push(p); cnt[p.district] += 1; } else { unplaced += 1; }
      });
      var mx = Math.max(1, cnt.Rasuwa, cnt.Nuwakot, cnt.Gorkha);
      function inside(x, y, rings) {
        var c = false;
        rings.forEach(function (r) { for (var i = 0, j = r.length - 1; i < r.length; j = i++) { var xi = r[i][0], yi = r[i][1], xj = r[j][0], yj = r[j][1]; if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) { c = !c; } } });
        return c;
      }
      function fbox(f) {
        var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
        f.r.forEach(function (ring) { ring.forEach(function (q) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }); });
        return [x0, y0, x1, y1];
      }
      function place(f, m) {
        var bx = fbox(f), st = Math.max(bx[2] - bx[0], bx[3] - bx[1]) / 40, cand = [], out = [], x, y;
        for (x = bx[0] + st / 2; x < bx[2]; x += st) { for (y = bx[1] + st / 2; y < bx[3]; y += st) { if (inside(x, y, f.r)) { cand.push([x, y]); } } }
        var e = st * 1.2, core = cand.filter(function (c) { return inside(c[0] + e, c[1], f.r) && inside(c[0] - e, c[1], f.r) && inside(c[0], c[1] + e, f.r) && inside(c[0], c[1] - e, f.r); });
        var picked = false; [3.6, 2.6, 1.8].some(function (mul) { var ee = st * mul, cr = cand.filter(function (c) { return inside(c[0] + ee, c[1], f.r) && inside(c[0] - ee, c[1], f.r) && inside(c[0], c[1] + ee, f.r) && inside(c[0], c[1] - ee, f.r) && inside(c[0] + ee, c[1] + ee, f.r) && inside(c[0] - ee, c[1] - ee, f.r) && inside(c[0] + ee, c[1] - ee, f.r) && inside(c[0] - ee, c[1] + ee, f.r); }); if (cr.length >= m) { cand = cr; picked = true; return true; } return false; });
        if (!picked && core.length >= m) { cand = core; }
        if (!cand.length || !m) { return out; }
        var cx = 0, cy = 0;
        cand.forEach(function (c) { cx += c[0]; cy += c[1]; });
        cx /= cand.length; cy /= cand.length;
        var bi = 0, bd = 1e9;
        cand.forEach(function (c, i) { var d = (c[0] - cx) * (c[0] - cx) + (c[1] - cy) * (c[1] - cy); if (d < bd) { bd = d; bi = i; } });
        out.push(cand[bi]);
        while (out.length < m && out.length < cand.length) {
          var ni = 0, nm = -1;
          cand.forEach(function (c, i) { var mn = 1e9; out.forEach(function (o) { var d = (c[0] - o[0]) * (c[0] - o[0]) * k * k + (c[1] - o[1]) * (c[1] - o[1]); if (d < mn) { mn = d; } }); if (mn > nm) { nm = mn; ni = i; } });
          out.push(cand[ni]);
        }
        return out;
      }
      var DC = { Rasuwa: '#B4563B', Nuwakot: '#2A8C82', Gorkha: '#7058A3' };
      var ux0 = 1e9, uy0 = 1e9, ux1 = -1e9, uy1 = -1e9, labs = '', dots = '';
      var paths = M.features.map(function (f) {
        var d = f.r.map(function (ring) { return 'M' + ring.map(function (q) { return px(q[0]) + ' ' + py(q[1]); }).join(' L') + 'Z'; }).join(' ');
        if (HI.indexOf(f.n) < 0) { return '<path d="' + d + '" fill="#E3EFE8" stroke="#8FB5A2" stroke-width="0.6" vector-effect="non-scaling-stroke"/>'; }
        var bx = fbox(f);
        ux0 = Math.min(ux0, bx[0]); uy0 = Math.min(uy0, bx[1]); ux1 = Math.max(ux1, bx[2]); uy1 = Math.max(uy1, bx[3]);
        var lp = f.n === 'Rasuwa' ? [px(bx[2]) + 2, py((bx[1] + bx[3]) / 2) + 2, 'start'] : f.n === 'Nuwakot' ? [px((bx[0] + bx[2]) / 2), py(bx[1]) + 5, 'middle'] : [px((bx[0] + bx[2]) / 2), py(bx[3]) - 2, 'middle'];
        labs += '<text class="mlab" x="' + lp[0] + '" y="' + lp[1] + '" text-anchor="' + lp[2] + '" font-size="11" font-weight="700" fill="#0D4938" stroke="#FFFFFF" stroke-width="2.2" paint-order="stroke" pointer-events="none">' + esc(f.n) + '</text>';
        place(f, byD[f.n].length).forEach(function (pt, i) {
          var pr = byD[f.n][i], ph = pr.pre_flood_phase, fill = ph === 'operating' ? '#1F5FA8' : ph === 'under_construction' ? '#FFFFFF' : '#8A9A93', st = ph === 'under_construction' ? '#1F5FA8' : '#FFFFFF';
          dots += '<circle class="mdot" data-pid="' + esc(pr.project_id) + '" data-s="' + st + '" cx="' + px(pt[0]) + '" cy="' + py(pt[1]) + '" r="3.4" fill="' + fill + '" stroke="' + st + '" stroke-width="1.6" tabindex="0" role="button" aria-label="' + esc(pr.project_name) + ', ' + esc(f.n) + '" style="cursor:pointer"><title>' + esc(pr.project_name) + ' (' + esc(f.n) + ')</title></circle>';
        });
        var op = (0.25 + 0.35 * cnt[f.n] / mx).toFixed(2);
        return '<path d="' + d + '" fill="' + (DC[f.n] || '#1F5FA8') + '" fill-opacity="' + op + '" stroke="#0D4938" stroke-width="1.2" vector-effect="non-scaling-stroke"><title>' + esc(f.n) + ': ' + cnt[f.n] + ' projects stored</title></path>';
      }).join('');
      var pad = 0.22, foc = [px(ux0 - pad), py(uy1 + pad), +((ux1 - ux0 + 2 * pad) * k * S).toFixed(1), +((uy1 - uy0 + 2 * pad) * S).toFixed(1)];
      var bs = 'width:32px;height:32px;border:1px solid #8FB5A2;background:#fff;border-radius:6px;cursor:pointer;font-weight:700;color:#0D4938;font-size:15px;line-height:1';
      var placed = P.length - unplaced;
      var html = '<div style="position:relative;display:flex;gap:8px;align-items:flex-start"><svg id="nepmap" viewBox="0 0 ' + FW + ' ' + FH + '" style="flex:1 1 0;min-width:0;aspect-ratio:' + FW + '/' + FH + ';display:block;touch-action:none;cursor:grab" role="group" aria-label="Map of Nepal by district. Dots are projects placed inside their stored district.">' + paths + labs + dots + '</svg>' + '<div class="mapinset"><svg id="nepinset" viewBox="' + [foc[0], foc[1], foc[2] * 1.2, foc[3]].join(' ') + '" role="group" aria-label="Zoom on Rasuwa, Nuwakot and Gorkha districts">' + paths + labs + dots + '</svg><span>Project districts (dots are by district only)</span></div>' +
        '<div style="order:-1;flex:0 0 auto;display:flex;flex-direction:column;gap:4px">' +
        '<button type="button" data-mz="in" aria-label="Zoom in" style="' + bs + '">+</button><button type="button" data-mz="out" aria-label="Zoom out" style="' + bs + '">&minus;</button>' +
        '<button type="button" data-mz="fit" aria-label="Show all Nepal" title="Show all Nepal" style="' + bs + ';width:56px;font-size:11px">Nepal</button><button type="button" data-mz="foc" aria-label="Zoom to the project districts" title="Zoom to the project districts" style="' + bs + ';width:56px;font-size:11px">Zoom</button></div></div>' +
        '<div class="legend"><span><i class="lg ph-operating"></i>operating project</span><span><i class="lg ph-under_construction"></i>under construction</span><span><i class="lg ph-unknown"></i>phase unknown</span><span><i style="display:inline-block;width:14px;height:10px;background:#B4563B;opacity:.6;border:1px solid #0D4938"></i>Rasuwa, ' + cnt.Rasuwa + ' projects</span><span><i style="display:inline-block;width:14px;height:10px;background:#2A8C82;opacity:.6;border:1px solid #0D4938"></i>Nuwakot, ' + cnt.Nuwakot + ' projects</span><span><i style="display:inline-block;width:14px;height:10px;background:#7058A3;opacity:.6;border:1px solid #0D4938"></i>Gorkha, ' + cnt.Gorkha + ' projects</span><span>darker shade = more projects</span></div>' +
        '<p class="cap">Boundaries: Survey Department of Nepal via UN OCHA / HDX (COD-AB, ADM2). Simplified. Licence: to be confirmed. Dots show projects by stored district only; they are not site locations.</p><details class="mapnotes"><summary>Map notes and full credit</summary><p class="cap">Placed ' + placed + ' of ' + P.length + ' stored projects: Rasuwa ' + cnt.Rasuwa + ', Nuwakot ' + cnt.Nuwakot + ', Gorkha ' + cnt.Gorkha + '.' + (unplaced ? ' ' + unplaced + ' stored project has no district stated and is not drawn.' : '') + ' Dots are placed inside the stored district by a fixed rule. They are not site locations; no coordinates are held. Approximate, by district only; not an official border map; some border areas are disputed.</p>' +
        '<p class="cap">District boundaries: Survey Department of Nepal; processed by the UN Resident Coordinator&rsquo;s Office in Nepal; published by UN OCHA through the Humanitarian Data Exchange (HDX), Nepal &ndash; Subnational Administrative Boundaries (COD-AB), ADM2, 77 districts; file field valid_on ' + esc(M.valid_on) + '. Simplified for dashboard display. Licence: to be confirmed.</p></details>';
      return { html: html, full: [0, 0, FW, FH], focus: foc };
    })();
    var schem = '<div style="margin-top:12px">' + App.card('Schematic of projects and grid assets', 'Not geographically accurate or to scale. Projects are placed by their stored district; no coordinates are held.', diagram + legend) + '</div>';

    var IDENT = (function () {
      var RC = D.rdna_claims || [], TR = D.trade || [], AS = D.assets || [];
      function claim(id) { return RC.filter(function (r) { return r.claim_id === id; })[0]; }
      function kpi(t, body, note) { return '<div class="kpi"><h4>' + esc(t) + '</h4>' + body + (note ? '<p>' + note + '</p>' : '') + '</div>'; }
      function na(why) { return '<div class="kpi-na">Not available</div><p>' + esc(why) + '</p>'; }
      var cards = [];
      cards.push(kpi('Capacity listed in event records',
        '<ul><li><b>EVT-002:</b> ' + fmt(e2.totalMw, 1) + ' MW across ' + e2.projects + ' projects</li><li><b>EVT-004:</b> ' + fmt(e4.totalMw, 2) + ' MW across ' + e4.projects + ' projects</li></ul>',
        'Listed, installed or licensed capacity associated with each event. It is not damaged or unavailable capacity. The two events are separate and are never added.'));
      var gl = RC.filter(function (r) { return r.category === 'generation_loss'; });
      cards.push(kpi('Generation loss',
        '<div class="kpi-na">Observed: not available</div>' + (gl.length ? '<ul>' + gl.map(function (r) { return '<li>' + esc(/total/i.test(r.item) ? 'Total, ' + String(r.item).replace(/,\s*total$/i, '').toLowerCase() : 'Of which ' + String(r.item).replace(/^.*:\s*/, '')) + ': <b>' + fmt(Number(r.value), 2) + '</b> ' + esc(r.unit) + '</li>'; }).join('') + '</ul>' : ''),
        'No observed post-flood generation data is stored. Any figure listed is an RDNA estimate that uses assumed generation and outage periods. It is not measured loss and is not added. Lines marked "Of which" appear to be components of the total (arithmetic match), not additional losses.'));
      cards.push(kpi('Transmission impact', na('No damage status is stored for grid assets. ' + AS.length + ' grid assets are listed as structure only.')));
      var d1 = claim('RDNA-01');
      cards.push(d1 ? kpi('Estimated damage (RDNA estimate)',
        '<div class="kpi-v">' + fmt(Number(d1.value), 2) + ' <small>' + esc(d1.unit) + '</small></div><p>' + esc(d1.item) + '</p>',
        'Assessment estimate from the RDNA (' + esc(d1.source_id) + '). Not independently verified, not an observed loss, and not added to other figures.')
        : kpi('Estimated damage (RDNA estimate)', na('The RDNA claim RDNA-01 was not found in the stored data.')));
      var tfy = TR.filter(function (r) { return r.fiscal_year === ann.fiscal_year; });
      cards.push(tfy.length ? kpi('Export capacity, ' + App.fyLabel(ann.fiscal_year),
        '<ul>' + tfy.map(function (r) { return '<li><b>' + esc(r.country) + ':</b> ' + fmt(r.export_capacity_mw, 2) + ' MW</li>'; }).join('') + '</ul>',
        'Export capacity as stored for each country. It is not actual exports and not a flood-related constraint. Countries are not added.')
        : kpi('Export capacity', na('No trade rows are stored for the latest fiscal year.')));
      var nv = L.filter(function (r) { return r.verified !== 'No'; }).length;
      cards.push(kpi('Recovery status',
        '<div class="kpi-na">Not available</div><p>No verified restoration or recovery observations are currently available in the stored data. There are later event records, but their status is unverified.</p>',
        esc(nv === 0 ? 'No verified status-log entries currently available (' + L.length + ' entries stored).' : nv + ' of ' + L.length + ' status-log entries are marked verified.')));
      return '<div class="ident"><div class="ident-t" role="heading" aria-level="1">From Flood Damage to Electricity Export Recovery in Nepal</div>' +
        '<div class="ident-s">Generation, Transmission Constraints, and Cross-Border Trade after the 2026 Rasuwa&ndash;Bhotekoshi Flood</div>' +
        '<div class="ident-m">Dashboard data built ' + esc((D.meta && D.meta.built) || 'date not stated') + '</div></div>' +
        '<div class="kpis">' + cards.join('') + '</div>';
    })();
    root.innerHTML = IDENT + '<div class="hero"><div class="card-head"><h3>Nepal&rsquo;s electricity system</h3><span class="card-sub">Baseline, flood impact and recovery</span></div>' +
      '<div class="hero-body"><div class="hero-l"><h3>What the evidence shows</h3>' + left + '</div>' +
      '<div class="hero-c">' + MAPV.html + '</div>' +
      '<div class="hero-r"><h3>Selected asset</h3>' + detail(L, E) + '</div></div></div>' + schem;
    (function () { var id = root.querySelector('.ident'); if (!id || !RQ || !BN) { return; } id.parentNode.insertBefore(RQ, id.nextSibling); RQ.classList.add('rq-sub'); var det = document.createElement('details'); det.className = 'readfirst'; var sm = document.createElement('summary'); sm.textContent = 'Read first: how to read these figures'; det.appendChild(sm); det.appendChild(BN); id.parentNode.insertBefore(det, RQ.nextSibling); var kp = root.querySelector('.kpis'), hh = root.querySelector('.hero'); var A2 = D.annual.slice().sort(function (a, b) { return a.fiscal_year - b.fiscal_year; }), LB = A2.map(function (r) { return App.fyLabel(r.fiscal_year) + (String(r.source_report || '').toLowerCase().indexOf('provisional') >= 0 ? ' (prov.)' : ''); }), TF = (D.trade || []).filter(function (r) { return r.fiscal_year === ann.fiscal_year; }), anyX = TF.some(function (r) { return r.export_gwh !== null && r.export_gwh !== undefined && r.export_gwh !== ''; });
    var c1 = '<div class="ovchart">' + App.lineChart({ title: 'Exports and imports', labels: LB, unit: 'GWh', series: [{ name: 'Exports', color: '#0D4938', values: A2.map(function (r) { return r.export_gwh; }) }, { name: 'Imports', color: '#1F5FA8', values: A2.map(function (r) { return r.import_gwh; }) }] }) + '</div>';
    var c2 = TF.length ? '<div class="ovchart">' + App.barChart({ title: 'Approved export capacity', labels: TF.map(function (r) { return r.country; }), unit: 'MW', dec: 2, tickDec: 0, series: [{ name: 'Approved export capacity', color: '#0D4938', values: TF.map(function (r) { return r.export_capacity_mw; }) }] }) + '</div>' : '<div class="empty">No trade rows are stored for the latest fiscal year.</div>';
    var row2 = App.card('Electricity exports and imports', 'GWh by fiscal year, as stored. (prov.) means provisional, subject to audit. Not a generation or demand balance.', c1 + '<a class="viewlink" href="#s1">View baseline details</a>') + App.card('Approved export capacity, ' + App.fyLabel(ann.fiscal_year), 'Approved export capacity in MW. It is not actual exports and not a flood-related constraint. ' + (anyX ? 'Actual exports by country are shown on the trade page.' : 'Actual exports by country are not stored for this year.'), c2 + '<a class="viewlink" href="#s4">View trade details</a>');
    var ro = document.createElement('div'); ro.className = 'ovrow'; ro.innerHTML = row2;
    var RCs = D.rdna_claims || [];
    function hbars(rows, cls) { var mx = Math.max.apply(null, rows.map(function (r) { return Number(r.value) || 0; }).concat([1])); return rows.map(function (r) { var v = Number(r.value) || 0; return '<div class="hb ' + cls + '"><span>' + esc(String(r.item).replace(/^(Damage|Recovery needs):\s*/i, '')) + '</span><span class="bar"><i style="width:' + Math.max(0.8, v / mx * 100).toFixed(1) + '%"></i></span><b>' + fmt(v, 2) + '</b></div>'; }).join(''); }
    var dmg = RCs.filter(function (r) { return r.category === 'damage' && !/total/i.test(r.item); }), rec = RCs.filter(function (r) { return r.category === 'recovery_need' && !/total/i.test(r.item); }), dTot = RCs.filter(function (r) { return r.category === 'damage' && /total/i.test(r.item); })[0];
    var dSum = dmg.reduce(function (t, r) { return t + (Number(r.value) || 0); }, 0);
    var dNote = dTot ? (Math.abs(dSum - Number(dTot.value)) < 0.01 ? 'The components sum to the stated total of ' + fmt(Number(dTot.value), 2) + ' (my calculation; the total is not drawn).' : 'The components do not sum to the stated total of ' + fmt(Number(dTot.value), 2) + '; the difference is not explained in the stored data.') : 'No stated total is stored.';
    var dr = (dmg.length || rec.length) ? '<h4 class="hbh">Asset damage, NPR crore (RDNA estimate)</h4>' + (dmg.length ? hbars(dmg, '') : '<div class="empty">No damage components stored.</div>') + '<h4 class="hbh">Recovery needs, NPR crore (RDNA estimate)</h4>' + (rec.length ? hbars(rec, 'g') : '<div class="empty">No recovery components stored.</div>') + '<p class="cap">Bars are scaled to the largest item in each group; the number beside each bar is the stored value. Assessment estimates from the RDNA (' + esc(((dTot || dmg[0] || rec[0] || {}).source_id) || 'source not stated') + '), not independently verified and not observed costs. ' + esc(dNote) + ' Damage, loss and recovery cost are different measures and are not added.</p>' : '<div class="empty">No RDNA estimates are stored.</div>';
    var nOpen = (D.conflicts || []).filter(function (r) { return String(r.resolution_status || '').indexOf('open') === 0; }).length, nVer = L.filter(function (r) { return r.verified !== 'No'; }).length;
    function rs(n, t) { return '<div class="rs"><b>' + esc(n) + '</b><span>' + t + '</span></div>'; }
    var rst = '<div class="rsgrid">' + rs(D.sources.length, 'sources in the database') + rs(D.events.length, 'events recorded (kept separate)') + rs(nVer + ' of ' + L.length, 'status-log entries verified') + rs(nOpen, 'open conflicts between sources' + (function () { var m = (D.conflicts || []).filter(function (r) { return String(r.resolution_status || '').indexOf('membership') >= 0; }).length; return m ? ' (' + (nOpen - m) + ' open, ' + m + ' with membership unconfirmed)' : ''; })()) + '</div><p class="cap">Counts are read from the stored tables. Evidence is added over time, so these numbers change as records are verified.</p><a class="viewlink" href="#s6">View sources and evidence</a>';
    var ro2 = document.createElement('div'); ro2.className = 'ovrow ovrow2'; ro2.innerHTML = App.card('Damage and recovery evidence', 'RDNA energy-sector estimates, as stored.', dr) + App.card('Research status', 'What the stored data holds right now.', rst);
    var reg = L.slice(0, 6), regT = App.table([{ h: 'Event', f: function (r) { return esc(r.event_id); } }, { h: 'Project', f: function (r) { var p = App.P[r.project_id]; return esc(p ? p.project_name : r.project_id); } }, { h: 'Listed MW', cls: 'num', f: function (r) { return r.affected_mw === null || r.affected_mw === undefined ? 'not stated' : fmt(r.affected_mw, 2); } }, { h: 'Reported condition', f: function (r) { return esc(r.physical_condition || 'not stated'); } }, { h: 'Verified', f: function (r) { return esc(r.verified); } }], reg);
    var rg = document.createElement('div'); rg.className = 'ovfull'; rg.innerHTML = App.card('Flood asset register', 'Showing ' + reg.length + ' of ' + L.length + ' status-log entries, in stored order. Listed MW is installed or licensed capacity, not damaged or unavailable MW. Events are never added.', regT + '<a class="viewlink" href="#s2">View all entries</a>');
    function eqC(a, k) { var o = {}; a.forEach(function (r) { var v = (r[k] === null || r[k] === undefined || r[k] === '') ? '(empty)' : String(r[k]); o[v] = (o[v] || 0) + 1; }); return o; }
    function eqL(s) { s = String(s).replace(/_/g, ' '); return s.charAt(0).toUpperCase() + s.slice(1); }
    function sb(items) { var tot = items.reduce(function (t, i) { return t + i[1]; }, 0) || 1; return '<div class="sb" role="img" aria-label="' + esc(items.map(function (i) { return i[0] + ' ' + i[1]; }).join(', ')) + '">' + items.map(function (i, x) { return i[1] ? '<i class="s' + x + '" style="width:' + (i[1] / tot * 100).toFixed(1) + '%"></i>' : ''; }).join('') + '</div><ul class="sbl">' + items.map(function (i, x) { return '<li><i class="s' + x + '"></i>' + esc(i[0]) + ': <b>' + i[1] + '</b></li>'; }).join('') + '</ul>'; }
    function ordered(o, order, lab) { var out = order.filter(function (k) { return o[k]; }).map(function (k) { return [lab && lab[k] ? lab[k] : eqL(k), o[k]]; }); Object.keys(o).filter(function (k) { return order.indexOf(k) < 0; }).forEach(function (k) { out.push([eqL(k), o[k]]); }); return out; }
    var rcE = eqC(RCs, 'evidence_type'), rcV = RCs.filter(function (r) { return r.verified !== 'No'; }).length, rcLoc = RCs.filter(function (r) { return r.located_in_source === 'Yes'; }).length;
    var slV = L.filter(function (r) { return r.verified !== 'No'; }).length, slMw = L.filter(function (r) { return r.affected_mw !== null && r.affected_mw !== undefined; }).length, slAv = L.filter(function (r) { return r.available_mw === null || r.available_mw === undefined; }).length;
    var cfC = eqC(D.conflicts || [], 'resolution_status'), scC = eqC(D.sources || [], 'source_type');
    var eqB = function (t, body) { return '<div class="eqb"><h4>' + esc(t) + '</h4>' + body + '</div>'; };
    var eqH = eqB('RDNA claims (' + RCs.length + ')', sb(ordered(rcE, ['estimated', 'reported'])) + '<p class="cap">Verified: <b>' + rcV + '</b> of ' + RCs.length + '. Located in the report: ' + rcLoc + ' of ' + RCs.length + '. Locating a figure is not verifying it.</p>') +
      eqB('Status-log entries (' + L.length + ')', sb([['Verified', slV], ['Not verified', L.length - slV]]) + '<p class="cap">' + slMw + ' list an MW figure and ' + (L.length - slMw) + ' do not. Listed MW is installed or licensed capacity.</p>') +
      eqB('Source conflicts (' + (D.conflicts || []).length + ')', sb(ordered(cfC, ['open', 'open_membership_unconfirmed', 'resolved_provisionally', 'resolved'], { open_membership_unconfirmed: 'Open, membership unconfirmed', resolved_provisionally: 'Resolved provisionally' }))) +
      eqB('Sources (' + (D.sources || []).length + ')', sb(ordered(scC, ['Primary', 'Secondary', 'Tertiary'])) + '<p class="cap">Source type says who wrote the document. It does not say whether its figures are verified.</p>') +
      eqB('Not stored', '<ul class="sbl"><li>Available MW: empty in <b>' + slAv + '</b> of ' + L.length + ' status-log entries</li><li>Observed post-flood generation and trade: not stored</li><li>Grid-asset damage status: not stored</li></ul>');
    var eq = document.createElement('div'); eq.className = 'ovfull ovfull-eq'; eq.innerHTML = App.card('Evidence quality', 'Counts are kept separate by table and are not added together. Verified is shown as stored; a source type, or finding a figure in a report, does not make a figure verified.', '<div class="eqgrid">' + eqH + '</div>');
    if (kp && hh) { hh.parentNode.insertBefore(ro, hh.nextSibling); hh.parentNode.insertBefore(ro2, ro.nextSibling); hh.parentNode.insertBefore(eq, ro2.nextSibling); hh.parentNode.insertBefore(rg, eq.nextSibling); hh.parentNode.insertBefore(kp, rg.nextSibling); }
    (function () {
      var hero = root.querySelector('.hero'), hl = root.querySelector('.hero-l');
      if (hero && hl) { hl.classList.add('hero-sum'); hero.appendChild(hl); }
      var kk = root.querySelector('.kpis'), grid = root.querySelector('.eqgrid');
      if (kk) {
        [].slice.call(kk.querySelectorAll('.kpi')).forEach(function (k) {
          var h4 = k.querySelector('h4'), t = h4 ? h4.textContent : '';
          if (/^(Generation loss|Transmission impact)/.test(t) && grid) { k.className = 'eqb'; grid.appendChild(k); }
        });
        if (hero) { hero.parentNode.insertBefore(kk, hero.nextSibling); }
      }
      var h3s = [].slice.call(root.querySelectorAll('.card h3')).filter(function (x) { return x.textContent === 'Schematic of projects and grid assets'; });
      if (h3s.length) {
        var wrap = h3s[0].parentNode.parentNode, dt = document.createElement('details'), sm = document.createElement('summary');
        dt.className = 'schemwrap'; sm.textContent = 'Schematic of projects and grid assets (open to view)';
        dt.appendChild(sm); wrap.parentNode.insertBefore(dt, wrap); dt.appendChild(wrap);
        root.appendChild(dt);
      }
    })();
    (function () {
      var r2 = root.querySelector('.ovrow2');
      if (r2 && !root.querySelector('.master')) {
        var m = document.createElement('div'); m.className = 'card master';
        m.innerHTML = '<h3>Evidence at a glance</h3><div class="cap">Damage and recovery estimates, and what the stored records currently hold.</div>';
        r2.parentNode.insertBefore(m, r2); m.appendChild(r2);
      }
      var rgc = [].slice.call(root.querySelectorAll('.ovfull')).filter(function (x) { return x.textContent.indexOf('Flood asset register') >= 0; })[0];
      var tw = rgc && rgc.querySelector('.tablewrap');
      if (tw) {
        var rows = L.slice(0, 6), mx = Math.max.apply(null, rows.map(function (r) { return Number(r.affected_mw) || 0; }).concat([1]));
        var vh = rows.map(function (r) {
          var p = App.P && App.P[r.project_id], has = r.affected_mw !== null && r.affected_mw !== undefined, v = Number(r.affected_mw) || 0;
          return '<div class="rg-row"><span class="rg-n"><b>' + esc(p ? p.project_name : r.project_id) + '</b><small>' + esc(r.event_id) + '</small></span>' +
            '<span class="rg-bar" aria-hidden="true">' + (has ? '<i style="width:' + Math.max(1.5, v / mx * 100).toFixed(1) + '%"></i>' : '') + '</span>' +
            '<b class="rg-v">' + (has ? fmt(v, 2) + ' MW' : 'not stated') + '</b>' +
            '<span class="chip">Condition: ' + esc(r.physical_condition || 'not stated') + '</span>' +
            '<span class="chip chip-no">Verified: ' + esc(r.verified) + '</span></div>';
        }).join('');
        var vw = document.createElement('div'); vw.className = 'rg-list'; vw.innerHTML = vh + '<p class="cap">Bars are scaled to the largest of the six rows shown. Listed MW is installed or licensed capacity, not damaged MW.</p>';
        tw.parentNode.replaceChild(vw, tw);
      }
    })();
    (function () {
      var mc = root.querySelector('.master');
      if (!mc || root.querySelector('.timeline')) { return; }
      var EV = (D.events || []).slice().sort(function (a, b) { return String(a.event_date || '9999').localeCompare(String(b.event_date || '9999')); });
      function cut(s, n) { s = String(s == null ? '' : s); return s.length > n ? s.slice(0, n - 3) + '...' : s; }
      var items = EV.map(function (e) {
        return '<li class="tl-item"><span class="tl-dot" aria-hidden="true"></span><div><b>' + esc(e.event_date || 'date not stated') + '</b> <span class="chip">' + esc(e.event_id) + '</span> <span class="chip chip-no">Not independently verified</span>' +
          '<div class="tl-t">' + esc(e.description || 'description not stated') + '</div>' +
          '<div class="cap">' + (e.location ? 'Location as stored: ' + esc(e.location) + '. ' : '') + (e.notes ? 'Note: ' + esc(cut(e.notes, 160)) : '') + '</div></div></li>';
      }).join('');
      items += '<li class="tl-item tl-gap"><span class="tl-dot" aria-hidden="true"></span><div><b>Restoration, recovery and current position</b><div class="tl-t">Not stored. No verified restoration or recovery observations are currently available in the stored data. There are later event records, but their status is unverified.</div></div></li>';
      var cd = document.createElement('div'); cd.className = 'ovfull timeline';
      cd.innerHTML = App.card('Event timeline', 'Events in date order, as stored. Dates and descriptions are shown as recorded and none is independently verified. Events are kept separate and are not added together.', '<ol class="tl">' + items + '</ol><a class="viewlink" href="#flood">View flood events and damage</a>');
      mc.parentNode.insertBefore(cd, mc);
    })(); })();
    (function () {
      var svgEl = root.querySelector('#nepmap');
      if (!svgEl || !MAPV.full) { return; }
      var full = MAPV.full, cur = full.slice(), moved = false, lx = 0, ly = 0, down = false;
      function each(sel2, fn) { [].forEach.call(svgEl.querySelectorAll(sel2), fn); }
      function apply(vb) {
        cur = vb; svgEl.setAttribute('viewBox', vb.join(' ')); svgEl.classList.toggle('whole', full[2] / vb[2] < 2);
        var z = full[2] / vb[2];
        each('circle.mdot', function (c) { c.setAttribute('r', (4.2 / Math.pow(z, 0.55)).toFixed(2)); });
        each('text.mlab', function (t) { t.setAttribute('font-size', (14 / Math.pow(z, 0.8)).toFixed(2)); t.setAttribute('stroke-width', (2.8 / Math.pow(z, 0.8)).toFixed(2)); });
      }
      function zoomBy(f) {
        var nw = Math.min(full[2], Math.max(full[2] / 14, cur[2] / f)), nh = nw * full[3] / full[2];
        apply([cur[0] + cur[2] / 2 - nw / 2, cur[1] + cur[3] / 2 - nh / 2, nw, nh]);
      }
      function mark() {
        [].forEach.call(root.querySelectorAll('circle.mdot'), function (c) {
          var on = sel && sel.kind === 'p' && sel.id === c.getAttribute('data-pid');
          c.setAttribute('stroke', on ? '#E0A92B' : c.getAttribute('data-s')); c.setAttribute('stroke-width', on ? '2.6' : '1.6');
        });
      }
      function pick(pid) {
        sel = { kind: 'p', id: pid };
        var hr = root.querySelector('.hero-r');
        if (hr) { hr.innerHTML = '<h3>Selected asset</h3>' + detail(L, E); }
        mark();
      }
      [].forEach.call(root.querySelectorAll('[data-mz]'), function (bt) {
        bt.addEventListener('click', function () {
          var m = bt.getAttribute('data-mz');
          if (m === 'in') { zoomBy(1.6); } else if (m === 'out') { zoomBy(1 / 1.6); } else if (m === 'fit') { apply(full.slice()); } else { apply(MAPV.focus.slice()); }
        });
      });
      svgEl.addEventListener('pointerdown', function (ev) { down = true; moved = false; lx = ev.clientX; ly = ev.clientY; });
      svgEl.addEventListener('pointermove', function (ev) {
        if (!down) { return; }
        var dx = ev.clientX - lx, dy = ev.clientY - ly;
        if (Math.abs(dx) + Math.abs(dy) < 1) { return; }
        if (Math.abs(dx) + Math.abs(dy) > 3) { moved = true; }
        var u = cur[2] / svgEl.clientWidth; lx = ev.clientX; ly = ev.clientY;
        if (moved) { apply([cur[0] - dx * u, cur[1] - dy * u, cur[2], cur[3]]); }
      });
      svgEl.addEventListener('pointerup', function () { down = false; });
      svgEl.addEventListener('pointerleave', function () { down = false; });
      svgEl.addEventListener('click', function (ev) {
        if (moved) { moved = false; return; }
        var pid = ev.target.getAttribute && ev.target.getAttribute('data-pid');
        if (pid) { pick(pid); }
      });
      svgEl.addEventListener('keydown', function (ev) {
        var pid = ev.target.getAttribute && ev.target.getAttribute('data-pid');
        if (pid && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); pick(pid); }
      });
      var ins = root.querySelector('#nepinset');
      if (ins) {
        ins.addEventListener('click', function (ev) { var pid = ev.target.getAttribute && ev.target.getAttribute('data-pid'); if (pid) { pick(pid); } });
        ins.addEventListener('keydown', function (ev) { var pid = ev.target.getAttribute && ev.target.getAttribute('data-pid'); if (pid && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); pick(pid); } });
      }
      mark();
      apply(full.slice());
    })();
    Array.prototype.forEach.call(root.querySelectorAll('.node'), function (n) {
      function pick() { sel = { kind: n.getAttribute('data-k'), id: n.getAttribute('data-id') }; App.render(); }
      n.addEventListener('click', pick);
      n.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
    });
  });
})();
