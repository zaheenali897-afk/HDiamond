/*
 * Variable products: when the customer picks one option per attribute, find the matching variation
 * (from #variation-data, rendered by Django) and show its price, SKU, availability and image.
 * Options that cannot form an available combination with the current choices are greyed out.
 * Without JavaScript the form still works: the server finds the variation from the chosen options.
 */
(function () {
    var form = document.getElementById('variationForm');
    var dataEl = document.getElementById('variation-data');
    if (!form || !dataEl) return;

    var variations = JSON.parse(dataEl.textContent);
    var groups = Array.prototype.slice.call(form.querySelectorAll('.variation-group'));
    var hidden = document.getElementById('variationInput');
    var priceEl = document.getElementById('variationPrice');
    var skuEl = document.getElementById('variationSku');
    var descEl = document.getElementById('variationDescription');
    var availEl = document.getElementById('variationAvailability');
    var msgEl = document.getElementById('variationMessage');
    var submit = document.getElementById('button1');
    var mainImage = document.getElementById('mainImage');
    var startPrice = priceEl ? priceEl.innerHTML : '';
    var startSku = skuEl ? skuEl.textContent : '';
    var startAvail = availEl ? availEl.textContent : '';

    function selectedIn(group) {
        var radio = group.querySelector('input[type=radio]:checked');
        if (radio) return { id: parseInt(radio.value, 10), name: radio.dataset.name };
        var select = group.querySelector('select');
        if (select && select.value) return { id: parseInt(select.value, 10), name: select.options[select.selectedIndex].text };
        return null;
    }

    function choices() { return groups.map(selectedIn); }

    function matches(variation, ids) {
        return ids.every(function (id) { return variation.values.indexOf(id) !== -1; });
    }

    function escapeHtml(s) {
        return String(s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; });
    }

    function update() {
        var picked = choices();
        // Show the chosen name next to each attribute label, and grey out impossible options.
        groups.forEach(function (group, gi) {
            var sel = picked[gi];
            var nameEl = group.querySelector('[data-selected-name]');
            if (nameEl) nameEl.textContent = sel ? sel.name : '';
            var others = picked.filter(function (p, i) { return p && i !== gi; }).map(function (p) { return p.id; });
            group.querySelectorAll('input[type=radio], option[value]').forEach(function (input) {
                if (!input.value) return;
                var id = parseInt(input.value, 10);
                var possible = variations.some(function (v) { return v.purchasable && matches(v, others.concat([id])); });
                var label = input.closest('label');
                if (label) {
                    label.classList.toggle('is-unavailable', !possible);
                    label.classList.toggle('is-selected', input.checked);
                }
                if (input.tagName === 'OPTION') input.textContent = input.textContent.replace(/ \(unavailable\)$/, '') + (possible ? '' : ' (unavailable)');
            });
        });

        var complete = picked.every(Boolean);
        var ids = picked.filter(Boolean).map(function (p) { return p.id; });
        var match = complete ? variations.filter(function (v) { return v.values.length === ids.length && matches(v, ids); })[0] : null;

        hidden.value = match ? match.id : '';
        if (!match) {
            if (priceEl) priceEl.innerHTML = startPrice;
            if (skuEl) skuEl.textContent = startSku;
            if (descEl) { descEl.textContent = ''; descEl.hidden = true; }
            if (availEl) availEl.textContent = startAvail;
            msgEl.className = 'stock-line' + (complete ? ' out' : '');
            msgEl.textContent = complete ? 'This combination is not available. Please choose different options.' : 'Choose your options to see price and availability.';
            submit.disabled = complete;
            return;
        }
        if (priceEl) {
            priceEl.innerHTML = (match.on_sale ? '<s class="was-price">£' + escapeHtml(match.regular) + '</s>' : '') + '£' + escapeHtml(match.price);
        }
        if (skuEl) skuEl.textContent = match.sku;
        if (descEl) { descEl.textContent = match.description || ''; descEl.hidden = !match.description; }
        if (availEl) availEl.textContent = match.availability;
        submit.disabled = !match.purchasable;
        msgEl.className = 'stock-line' + (!match.purchasable ? ' out' : (match.stock !== null && match.stock <= 3 ? ' low' : ''));
        if (!match.purchasable) msgEl.textContent = 'This option is not available right now — book an appointment to order.';
        else if (match.stock !== null && match.stock <= 3) msgEl.textContent = 'Only ' + match.stock + ' left';
        else msgEl.textContent = match.availability;
        if (match.image && mainImage) {
            mainImage.src = match.image;
            mainImage.alt = match.label;
        }
    }

    form.addEventListener('change', update);
    update();
})();
