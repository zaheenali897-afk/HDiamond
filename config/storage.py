"""
Static files for production: compressed + cache-busted (WhiteNoise), but tolerant of url() references in CSS
that point to files which don't exist.

Why: the original style.css (kept byte-for-byte unchanged) contains url('hero.avif') relative to the CSS folder,
where no such file exists (the hero picture lives in static/images/ and original-overrides.css points there).
The standard storage stops `collectstatic` with an error on such a reference; this one leaves it unchanged and
logs a warning, so deployment works without editing the original CSS.
"""
import logging

from whitenoise.storage import CompressedManifestStaticFilesStorage

log = logging.getLogger(__name__)


class ForgivingManifestStaticFilesStorage(CompressedManifestStaticFilesStorage):
    def url_converter(self, name, hashed_files, template=None):
        convert = super().url_converter(name, hashed_files, template)

        def safe_convert(matchobj):
            try:
                return convert(matchobj)
            except ValueError:
                log.warning("Static file referenced in %s not found; reference left unchanged: %s",
                            name, matchobj.groupdict().get("url"))
                return matchobj.groupdict().get("matched", matchobj.group(0))

        return safe_convert
