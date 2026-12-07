/*
 * Product page gallery.
 * - Clicking a thumbnail shows it as the main image.
 * - Clicking a metal colour swaps the whole gallery to that colour's photos.
 * The photo lists come from the database (rendered into #gallery-data by Django).
 */
(function () {
    var dataEl = document.getElementById('gallery-data');
    var root = document.querySelector('[data-product-gallery]');
    if (!dataEl || !root) return;

    var gallery = JSON.parse(dataEl.textContent);
    var mainImage = document.getElementById('mainImage');
    var thumbs = document.getElementById('thumbs');
    var colourName = document.getElementById('colourName');

    function showImage(btn) {
        mainImage.src = btn.dataset.src;
        mainImage.alt = btn.dataset.alt || '';
        thumbs.querySelectorAll('.thumb-btn').forEach(function (b) { b.classList.toggle('is-active', b === btn); });
    }

    function buildThumbs(images) {
        thumbs.innerHTML = '';
        images.forEach(function (img, i) {
            var btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'thumb-btn' + (i === 0 ? ' is-active' : '');
            btn.dataset.src = img.src;
            btn.dataset.alt = img.alt;
            btn.setAttribute('aria-label', 'Show image ' + (i + 1));
            var el = document.createElement('img');
            el.src = img.src;
            el.alt = '';
            el.className = 'small-image';
            btn.appendChild(el);
            thumbs.appendChild(btn);
        });
        if (images.length) {
            mainImage.src = images[0].src;
            mainImage.alt = images[0].alt || '';
        }
    }

    // Thumbnails (event delegation, so it also works after the list is rebuilt)
    thumbs.addEventListener('click', function (e) {
        var btn = e.target.closest('.thumb-btn');
        if (btn) showImage(btn);
    });

    // Metal colour swatches
    document.querySelectorAll('.colour-swatch').forEach(function (swatch) {
        swatch.addEventListener('click', function () {
            document.querySelectorAll('.colour-swatch').forEach(function (s) {
                s.classList.remove('is-selected');
                s.setAttribute('aria-pressed', 'false');
            });
            swatch.classList.add('is-selected');
            swatch.setAttribute('aria-pressed', 'true');
            if (colourName) colourName.textContent = swatch.dataset.name;
            var input = document.getElementById('colourInput');
            if (input) input.value = swatch.dataset.id;  // the colour that goes into the bag
            var images = gallery[swatch.dataset.colour];
            buildThumbs(images && images.length ? images : (gallery._all || []));
        });
    });

    // Swipe left/right on the main image (mobile)
    var startX = null;
    mainImage.addEventListener('touchstart', function (e) { startX = e.touches[0].clientX; }, { passive: true });
    mainImage.addEventListener('touchend', function (e) {
        if (startX === null) return;
        var dx = e.changedTouches[0].clientX - startX;
        startX = null;
        if (Math.abs(dx) < 40) return;
        var list = Array.prototype.slice.call(thumbs.querySelectorAll('.thumb-btn'));
        var i = list.findIndex(function (b) { return b.classList.contains('is-active'); });
        var next = list[(i + (dx < 0 ? 1 : -1) + list.length) % list.length];
        if (next) showImage(next);
    });
})();
