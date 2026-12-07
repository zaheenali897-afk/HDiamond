/*
 * Product page variations, WooCommerce style:
 * Product type (Simple / Variable) → Attributes tab (tick values) → Variations tab
 * ("Generate variations" saves the product and creates every missing combination in the database;
 * "Add manually"; bulk prices / stock). Row edits are saved with the product's "Save product" button.
 */
(function () {
    var box = document.getElementById('product-data');
    if (!box) return;
    var typeSelect = box.querySelector('select[name="product_type"]');
    var rows = document.getElementById('variationRows');
    var tpl = document.getElementById('variationTemplate');
    var total = document.querySelector('input[name="variations-TOTAL_FORMS"]');
    var attrData = JSON.parse(document.getElementById('attribute-data').textContent);

    // ---------- Simple / Variable ----------
    function syncType() {
        var variable = typeSelect && typeSelect.value === 'variable';
        document.querySelectorAll('.variable-only').forEach(function (el) { el.hidden = !variable; });
        document.querySelectorAll('.simple-only').forEach(function (el) { el.hidden = variable; });
    }
    if (typeSelect) typeSelect.addEventListener('change', syncType);
    syncType();

    // ---------- Tabs ----------
    function showTab(name) {
        box.querySelectorAll('.pd-tab').forEach(function (t) { t.classList.toggle('is-active', t.dataset.tab === name); });
        box.querySelectorAll('.pd-panel').forEach(function (p) { p.hidden = p.dataset.panel !== name; });
    }
    box.querySelectorAll('.pd-tab').forEach(function (t) {
        t.addEventListener('click', function () { showTab(t.dataset.tab); });
    });

    // ---------- Attributes ----------
    function usedForVariations(attr) {
        var cb = box.querySelector('[data-attribute-box="' + attr + '"] [data-for-variations]');
        return !cb || cb.checked;
    }
    function checkedValues() {   // {attributeId: [{id, label}]} — only attributes used for variations
        var out = {};
        box.querySelectorAll('input[name="variation_values"]:checked').forEach(function (cb) {
            if (!usedForVariations(cb.dataset.attribute)) return;
            (out[cb.dataset.attribute] = out[cb.dataset.attribute] || []).push({ id: cb.value, label: cb.dataset.label });
        });
        return out;
    }
    box.querySelectorAll('[data-select]').forEach(function (btn) {
        btn.addEventListener('click', function () {
            var on = btn.dataset.select === 'all';
            btn.closest('.attr-box').querySelectorAll('input[name="variation_values"]').forEach(function (cb) { cb.checked = on; });
            refresh();
        });
    });
    box.addEventListener('change', function (e) {
        if (e.target.name === 'variation_values' || e.target.name === 'variation_attr') refresh();
    });

    // ---------- Rows ----------
    function liveRows() {
        return Array.prototype.filter.call(rows.querySelectorAll('[data-var-row]'), function (r) {
            var del = r.querySelector('input[name$="-DELETE"]');
            return !(del && del.checked);
        });
    }
    function field(row, name) { return row.querySelector('[name$="-' + name + '"]'); }
    function summary(row) {
        var price = field(row, 'regular_price'), sale = field(row, 'sale_price'), stock = field(row, 'stock_quantity');
        var avail = field(row, 'availability'), active = field(row, 'is_active');
        var parts = [];
        if (price && price.value) {
            parts.push(sale && sale.value ? '£' + sale.value + ' (was £' + price.value + ')' : '£' + price.value);
        } else parts.push('<span class="bad">No price</span>');
        if (avail && avail.value === 'made_to_order') parts.push('Made to order');
        else if (avail && avail.value === 'unavailable') parts.push('Not available');
        else parts.push('Stock ' + (stock && stock.value ? stock.value : 0));
        if (active && !active.checked) parts.push('<span class="bad">Disabled</span>');
        row.querySelector('[data-summary]').innerHTML = parts.join(' · ');
    }
    function refresh() {
        var chosen = checkedValues();
        var all = rows.querySelectorAll('[data-var-row]');
        all.forEach(function (row, i) {
            row.querySelector('[data-num]').textContent = i + 1;
            var order = field(row, 'sort_order'); if (order) order.value = i;
            row.querySelectorAll('.var-attr-wrap').forEach(function (wrap) {
                var used = !!chosen[wrap.dataset.attribute];
                var select = wrap.querySelector('select');
                wrap.hidden = !used && !select.value;   // attributes this product doesn't use are hidden
                Array.prototype.forEach.call(select.options, function (opt) {
                    if (!opt.value) return;
                    var ticked = (chosen[wrap.dataset.attribute] || []).some(function (v) { return v.id === opt.value; });
                    opt.hidden = !ticked && opt.value !== select.value;
                });
            });
            var del = row.querySelector('input[name$="-DELETE"]');
            row.classList.toggle('is-removed', !!(del && del.checked));
            summary(row);
        });
        var n = liveRows().length;
        box.querySelector('[data-var-count]').textContent = n;
        box.querySelector('[data-empty]').hidden = n > 0;
    }
    function addRow(values) {   // values: {attributeId: valueId}
        var index = parseInt(total.value, 10);
        var holder = document.createElement('div');
        holder.innerHTML = tpl.innerHTML.replace(/__prefix__/g, index);
        var row = holder.firstElementChild;
        Object.keys(values || {}).forEach(function (attr) {
            var select = row.querySelector('.var-attr-wrap[data-attribute="' + attr + '"] select');
            if (select) select.value = values[attr];
        });
        var active = field(row, 'is_active'); if (active) active.checked = true;
        rows.appendChild(row);
        total.value = index + 1;
        return row;
    }
    // "Generate variations" is a real submit: the server saves the product and creates the missing combinations.
    box.querySelector('[data-generate]').addEventListener('click', function (e) {
        var chosen = checkedValues();
        if (!Object.keys(chosen).length) {
            e.preventDefault();
            alert('First tick some values under Attributes (with “Used for variations” on).');
            showTab('attributes');
            return;
        }
        var count = Object.keys(chosen).reduce(function (n, a) { return n * chosen[a].length; }, 1);
        var guess = (document.querySelector('input[name="regular_price"]') || {}).value || '';
        var first = rows.querySelector('input[name$="-regular_price"]');
        if (!guess && first) guess = first.value;
        var price = prompt('Up to ' + count + ' combination(s). Regular price for the NEW variations (£) — you can change each one afterwards:', guess);
        if (price === null || !price.replace(/[£,\s]/g, '')) { e.preventDefault(); return; }
        document.getElementById('generatePrice').value = price.replace(/[£,\s]/g, '');
    });
    box.querySelector('[data-add-row]').addEventListener('click', function () {
        var row = addRow({}); row.classList.add('is-open'); refresh();
    });
    rows.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-toggle-row]');
        if (btn) btn.closest('[data-var-row]').classList.toggle('is-open');
    });
    rows.addEventListener('input', function (e) { var r = e.target.closest('[data-var-row]'); if (r) summary(r); });
    rows.addEventListener('change', function () { refresh(); });
    box.querySelector('[data-expand-all]').addEventListener('click', function () {
        var open = !liveRows().every(function (r) { return r.classList.contains('is-open'); });
        liveRows().forEach(function (r) { r.classList.toggle('is-open', open); });
    });

    // ---------- Row selection ----------
    function selectedRows() {
        return liveRows().filter(function (r) { var c = r.querySelector('[data-row-select]'); return c && c.checked; });
    }
    box.querySelector('[data-select-all-rows]').addEventListener('change', function (e) {
        liveRows().forEach(function (r) { var c = r.querySelector('[data-row-select]'); if (c) c.checked = e.target.checked; });
    });

    // ---------- Bulk actions (selected rows, or all rows when none are selected) ----------
    box.querySelector('[data-bulk-go]').addEventListener('click', function () {
        var action = box.querySelector('[data-bulk]').value;
        if (!action) return;
        var targets = selectedRows().length ? selectedRows() : liveRows();
        if (action === 'delete_selected') {
            if (!selectedRows().length) { alert('Tick the variations to remove first.'); return; }
            if (confirm('Remove the ' + targets.length + ' selected variation(s) when you save?')) {
                targets.forEach(function (r) { r.querySelector('input[name$="-DELETE"]').checked = true; });
            }
            refresh();
            return;
        }
        if (!targets.length) { alert('There are no variations yet.'); return; }
        function ask(text) { var v = prompt(text); return v === null ? null : v.replace(/[£,\s]/g, ''); }
        var value;
        if (action === 'regular' && (value = ask('Regular price for every variation (£):')) !== null) {
            targets.forEach(function (r) { field(r, 'regular_price').value = value; });
        } else if ((action === 'increase' || action === 'decrease') && (value = ask('Percentage to ' + action + ' the regular prices by (e.g. 10):')) !== null) {
            var pct = parseFloat(value);
            if (isNaN(pct) || pct <= 0) { alert('Enter a percentage greater than 0.'); return; }
            targets.forEach(function (r) {
                var f = field(r, 'regular_price'), p = parseFloat(f.value);
                if (isNaN(p)) return;
                var next = action === 'increase' ? p * (1 + pct / 100) : p * (1 - pct / 100);
                f.value = Math.max(next, 0).toFixed(2);
                var sale = field(r, 'sale_price');   // a sale price must stay below the new regular price
                if (sale && sale.value && parseFloat(sale.value) >= parseFloat(f.value)) sale.value = '';
            });
        } else if (action === 'sale' && (value = ask('Sale price for every variation (£):')) !== null) {
            targets.forEach(function (r) { field(r, 'sale_price').value = value; });
        } else if (action === 'clear_sale') {
            targets.forEach(function (r) { field(r, 'sale_price').value = ''; });
        } else if (action === 'stock' && (value = ask('Stock for every variation:')) !== null) {
            targets.forEach(function (r) { field(r, 'stock_quantity').value = value; });
        } else if (action === 'made_to_order' || action === 'from_stock') {
            targets.forEach(function (r) { field(r, 'availability').value = action === 'made_to_order' ? 'made_to_order' : 'stock'; });
        } else if (action === 'enable' || action === 'disable') {
            targets.forEach(function (r) { field(r, 'is_active').checked = action === 'enable'; });
        } else if (action === 'delete' && confirm('Remove all variations when you save?')) {
            targets.forEach(function (r) { r.querySelector('input[name$="-DELETE"]').checked = true; });
        }
        refresh();
    });

    refresh();
    if ((location.hash === '#product-data' || location.hash === '#variations') && typeSelect && typeSelect.value === 'variable') {
        showTab(location.hash === '#variations' || liveRows().length ? 'variations' : 'attributes');
        box.scrollIntoView();
    }
    if (rows.querySelector('.has-errors')) showTab('variations');
})();
