"""Joins the files in src/ and the packed terrain into one index.html.
Run:  python3 build.py"""
import glob
js = "\n".join(open(f, encoding="utf8").read().rstrip() for f in sorted(glob.glob("src/*.js")))
page = open("src/index.html", encoding="utf8").read()
data = "\n".join(f'<script type="text/plain" id="{i}">{open(f).read()}</script>' for i, f in (("mapH", "terrain/h.b64"), ("mapW", "terrain/w.b64")))
page = page.replace("<!--HOLD-->\n", "").replace("<!--CODE-->", '<script type="module">\n' + js + "\n</script>").replace("<!--DATA-->", data)
open("index.html", "w", encoding="utf8").write(page)
print("index.html written,", round(len(page) / 1e6, 2), "MB")
