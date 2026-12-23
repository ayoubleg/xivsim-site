"""Exports what the Help page (docs.html) must not copy by hand: the key bindings table of the sim, the key names of
each keyboard layout, the pad buttons and the labels of the sim and of the extractor that the page quotes.

Sources, read only: crates/app/src/ui/keys.rs (the table `acts!` and `key_name`), the pad and mouse code of
crates/app/src, crates/app/locales/<lang>.ftl, crates/extract/locales/<lang>.ftl, and the English texts of the page
(site/public/js/docs/en.js) for the labels it quotes as {ui-...} or {x-<key of the extractor>}.

Writes site/data/help.json. Anything the parser does not recognise stops it with the file and the line: a silent
half-export would put wrong keys on the page. Run by site/build.py; alone: python -I site/tools/export_help.py
"""
import json
import re
import sys
from pathlib import Path

SITE = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(SITE))
import xenv  # noqa: E402  (XIVSIM_ROOT / XIVSIM_EXTRACT_ROOT, defaults = the monorepo layout)

LANGS = ["en", "fr", "de", "ja"]
KEYS_RS = "crates/app/src/ui/keys.rs"
APP_SRC = "crates/app/src"
APP_LOCALES = "crates/app/locales"
EXTRACT_LOCALES = "crates/extract/locales"
PAGE_TEXTS = "public/js/docs/en.js"  # relative to the site folder

MOD_LABELS = {"CTRL": "ui-kn-ctrl", "SHIFT": "ui-kn-shift", "ALT": "ui-kn-alt"}
MOUSE_LABELS = {"Left": "ui-kn-mouse-left", "Right": "ui-kn-mouse-right", "Middle": "ui-kn-mouse-middle"}

# Pad: where the code reads each button or axis (file -> names), and what the page lists. A button read somewhere new, or
# no longer read, stops the export: the rows below (and the `pad.*` texts of the page) have to be looked at again.
PAD_USES = {
    "game/control.rs": {"RightTrigger2", "LeftTrigger2", "LeftThumb", "South", "LeftStickX", "LeftStickY", "RightStickX", "RightStickY"},
    "ui/fight/targeting.rs": {"RightTrigger", "LeftTrigger"},
    "ui/fight/hud.rs": {"West", "North"},
    "ui/kit/input.rs": {"DPadLeft", "DPadRight", "DPadUp", "DPadDown", "LeftStickX", "LeftStickY", "LeftTrigger", "RightTrigger", "South", "East", "Start"},
}
# row id -> buttons; "LS", "RS", "DPAD" are named by the page's own texts
PAD_ROWS = [
    ("move", ["LS"]), ("camera", ["RS"]), ("jump", ["A"]), ("slot1", ["X"]), ("slot2", ["Y"]), ("target", ["RB", "LB"]),
    ("fly", ["RT", "LT"]), ("fast", ["L3"]), ("ui", ["DPAD", "A", "B"]), ("tabs", ["LB", "RB"]), ("menu", ["Start"]),
]
# Mouse behaviours and fixed keys that are not lines of the table: (file, text that must still be in it)
MUST_HAVE = [
    ("game/control.rs", "orbit_a && orbit_b"),          # both buttons = run forward
    ("game/control.rs", "AccumulatedMouseScroll"),      # wheel = zoom / flight speed
    ("ui/kit/input.rs", "KeyCode::Escape"),
    ("ui/kit/input.rs", "KeyCode::F7"),
]


class FormatError(Exception):
    pass


def read(root, rel):
    path = root / rel
    if not path.is_file():
        raise FormatError(f"{rel}: file not found")
    return path.read_text(encoding="utf-8")


def block(text, start, rel):
    """The lines between the line matching `start` and the first following line that is a lone `}`, with their numbers."""
    lines = text.split("\n")
    for i, line in enumerate(lines):
        if re.match(start, line):
            for j in range(i + 1, len(lines)):
                if lines[j].rstrip() == "}":
                    return [(n + 1, lines[n]) for n in range(i + 1, j)]
            raise FormatError(f"{rel}:{i + 1}: block never closed")
    raise FormatError(f"{rel}: no block matching {start!r}")


def parse_table(text):
    """The `acts! { ... }` table: one action per line."""
    row = re.compile(r'^\s*(\w+), "(\w+)", "(ui-ka-[\w-]+)", (\w+), (.+), (true|false);\s*$')
    acts = []
    for n, line in block(text, r"^acts! \{\s*$", KEYS_RS):
        if not line.strip() or line.strip().startswith("//"):
            continue
        m = row.match(line)
        if not m:
            raise FormatError(f"{KEYS_RS}:{n}: line of the `acts!` table not understood: {line.strip()}")
        _, ident, label, cat, default, rebind = m.groups()
        if s := re.fullmatch(r"Some\((.+)\)", default):
            default = s[1]
        if default == "None":  # no key until the player picks one
            bind = {"none": True}
        elif d := re.fullmatch(r"k\(KeyCode::(\w+)\)", default):
            bind = {"code": d[1], "mods": []}
        elif d := re.fullmatch(r'k\(if cfg!\(target_arch = "wasm32"\) \{ KeyCode::(\w+) \} else \{ KeyCode::(\w+) \}\)', default):
            # Preserve the desktop binding for existing readers. The browser may reserve that key.
            bind = {"code": d[2], "mods": [], "web": {"code": d[1], "mods": []}}
        elif d := re.fullmatch(r"km\(KeyCode::(\w+), ([A-Z |]+)\)", default):
            mods = [x.strip() for x in d[2].split("|")]
            if any(x not in MOD_LABELS for x in mods):
                raise FormatError(f"{KEYS_RS}:{n}: unknown modifier in {default}")
            bind = {"code": d[1], "mods": [x for x in MOD_LABELS if x in mods]}
        elif d := re.fullmatch(r"Bind::Mouse\(MouseButton::(\w+)\)", default):
            if d[1] not in MOUSE_LABELS:
                raise FormatError(f"{KEYS_RS}:{n}: unknown mouse button {d[1]}")
            bind = {"mouse": d[1]}
        else:
            raise FormatError(f"{KEYS_RS}:{n}: default binding not understood: {default}")
        acts.append({"id": ident, "label": label, "cat": cat, "rebind": rebind == "true", "bind": bind})
    if not acts:
        raise FormatError(f"{KEYS_RS}: the `acts!` table is empty")
    return acts


def parse_categories(text):
    shown = re.search(r"pub const SHOWN: \[Cat; \d+\] = \[([^\]]*)\];", text)
    labels = dict(re.findall(r'Cat::(\w+) => "(ui-kc-[\w-]+)"', text))
    if not shown or not labels:
        raise FormatError(f"{KEYS_RS}: categories (Cat::SHOWN / Cat::label) not found")
    order = re.findall(r"Cat::(\w+)", shown[1])
    return [(c, labels[c]) for c in order + [c for c in labels if c not in order]]


def parse_key_names(text):
    """`key_name_in`: the layouts (`let azerty = layout == Layout::Azerty;`) with the language `Layout::for_lang` gives
    them, their letters, the translated names and the plain signs."""
    body = block(text, r"^pub fn key_name_in\(", KEYS_RS)
    for_lang = {m[2].lower(): m[1] for m in re.finditer(r'"(\w\w)" => Layout::(\w+),', text)}
    layouts, overrides, special, literal = {}, {}, {}, {}
    for n, line in body:
        if m := re.search(r"let (\w+) = layout == Layout::(\w+);", line):
            if m[2].lower() != m[1] or m[2].lower() not in for_lang:
                raise FormatError(f"{KEYS_RS}:{n}: layout `{m[2]}` has no language in Layout::for_lang")
            layouts[m[1]] = for_lang[m[2].lower()]
        elif m := re.match(r'\s*KeyCode::(\w+) if (\w+) => "((?:\\.|[^"\\])*)"(?:\.to_string\(\)|\.into\(\)),', line):
            if m[2] not in layouts:
                raise FormatError(f"{KEYS_RS}:{n}: unknown layout condition `{m[2]}`")
            overrides.setdefault(m[2], {})[m[1]] = unescape(m[3])
        elif re.search(r"\bif \w+ =>", line) or re.search(r"\btr\.lang\b", line):
            raise FormatError(f"{KEYS_RS}:{n}: keyboard layout written in a way the export does not read: {line.strip()}")
        elif m := re.match(r'\s*KeyCode::(\w+) => special\("(ui-kn-[\w-]+)"\),', line):
            special[m[1]] = m[2]
        elif m := re.match(r'\s*KeyCode::(\w+) => "((?:\\.|[^"\\])*)"\.into\(\),', line):
            literal[m[1]] = unescape(m[2])
    if not special or not literal:
        raise FormatError(f"{KEYS_RS}: key names of `key_name` not found")
    if sorted(layouts) != sorted(overrides):
        raise FormatError(f"{KEYS_RS}: a layout of `key_name` has no key of its own ({sorted(layouts)} / {sorted(overrides)})")
    return layouts, overrides, special, literal


def unescape(s):
    return s.replace("\\\\", "\\").replace('\\"', '"')


def load_ftl(root, folder):
    """{lang: {key: value}} of the single-line messages."""
    out = {}
    for lang in LANGS:
        table = {}
        for line in read(root, f"{folder}/{lang}.ftl").split("\n"):
            if m := re.match(r"^([\w-]+) = (.*?)\s*$", line):
                table[m[1]] = m[2]
        out[lang] = table
    return out


def label(ftl, lang, key, folder):
    """A message in a language, English when the language has none; a message with variables cannot be quoted."""
    if key not in ftl["en"]:
        raise FormatError(f"{folder}/en.ftl: no message `{key}`")
    value = ftl[lang].get(key, ftl["en"][key])
    if "{" in value:
        raise FormatError(f"{folder}/{lang}.ftl: `{key}` has variables, the page cannot quote it")
    return value


def key_text(bind, lang, layout, names, app):
    """Text of a binding as `Bind::label` writes it, in a language and on a layout (None = QWERTY)."""
    _, overrides, special, literal = names
    t = lambda key: label(app, lang, key, APP_LOCALES)
    if "none" in bind:
        return "—"  # no default key: the same dash in every language
    if "mouse" in bind:
        return t(MOUSE_LABELS[bind["mouse"]])
    code = bind["code"]
    sided = {"ShiftRight": "ShiftLeft", "ControlRight": "ControlLeft", "AltRight": "AltLeft"}.get(code, code)
    if layout and sided in overrides[layout]:
        name = overrides[layout][sided]
    elif m := re.fullmatch(r"(?:Key([A-Z])|Digit(\d))", sided):
        name = m[1] or m[2]
    elif m := re.fullmatch(r"Numpad(\d)", sided):
        name = t("ui-kn-num") + m[1]
    elif sided in special:
        name = t(special[sided])
    elif sided in literal:
        name = literal[sided]
    elif re.fullmatch(r"F\d\d?", sided):
        name = sided
    else:
        raise FormatError(f"{KEYS_RS}: no name for the default key {code}")
    return "+".join([t(MOD_LABELS[m]) for m in bind["mods"]] + [name])


def check_code(root):
    """The pad and mouse code is still what the page describes."""
    found = {}
    for path in sorted((root / APP_SRC).rglob("*.rs")):
        used = set(re.findall(r"Gamepad(?:Button|Axis)::(\w+)", path.read_text(encoding="utf-8")))
        if used:
            found[path.relative_to(root / APP_SRC).as_posix()] = used
    if found != PAD_USES:
        diff = {f: sorted(found.get(f, set()) ^ PAD_USES.get(f, set())) for f in set(found) | set(PAD_USES) if found.get(f) != PAD_USES.get(f)}
        raise FormatError(f"{APP_SRC}: the pad buttons read by the code changed ({diff}): update PAD_USES / PAD_ROWS here and the pad texts of the page")
    for rel, needle in MUST_HAVE:
        if needle not in read(root, f"{APP_SRC}/{rel}"):
            raise FormatError(f"{APP_SRC}/{rel}: `{needle}` is gone: the mouse / fixed keys of the page have to be checked")


def export(root=None, extract=None, site=None):
    """root: sim checkout (crates/app); extract: extractor checkout (crates/extract/locales); site: the site folder.
    Defaults: XIVSIM_ROOT / XIVSIM_EXTRACT_ROOT (the monorepo layout when unset) and this site folder."""
    if root is None:
        root, extract = xenv.sim_root(), extract or xenv.extract_root()
    extract = extract if extract is not None else root
    site = site if site is not None else SITE
    text = read(root, KEYS_RS).replace("\r\n", "\n")
    acts = parse_table(text)
    cats = parse_categories(text)
    names = parse_key_names(text)
    layouts = names[0]
    app = load_ftl(root, APP_LOCALES)
    extractor = load_ftl(extract, EXTRACT_LOCALES)
    check_code(root)

    columns = [("qwerty", None)] + [(name, name) for name in layouts]
    per_lang = lambda key, ftl=app, folder=APP_LOCALES: {l: label(ftl, l, key, folder) for l in LANGS}
    unknown = sorted({a["cat"] for a in acts} - {c for c, _ in cats})
    if unknown:
        raise FormatError(f"{KEYS_RS}: category without a label: {unknown}")

    texts = read(site, PAGE_TEXTS)
    quoted = set(re.findall(r"\{((?:ui|x)-[a-z0-9-]+)\}", texts))
    # The settings tables use the simulator's own label as the row key.
    quoted.update(re.findall(r"['\"]setting\.(ui-[a-z0-9-]+)['\"]\s*:", texts))
    # the labels the page's code quotes itself
    quoted |= {"ui-cap-esc", "ui-cap-enter", "ui-kn-tab"}
    quoted |= {f"ui-lang-{lang}" for lang in layouts.values()}
    labels = {}
    for key in sorted(quoted):
        labels[key] = per_lang(key[2:], extractor, EXTRACT_LOCALES) if key.startswith("x-") else per_lang(key)

    def key_names(bind):
        return {i: {l: key_text(bind, l, layout, names, app) for l in LANGS} for i, layout in columns}

    return {
        "format": 1,
        "layouts": [{"id": i, "lang": layouts.get(i)} for i, _ in columns],
        "categories": [{"id": c, "label": per_lang(key)} for c, key in cats],
        "actions": [{
            "id": a["id"], "cat": a["cat"], "rebind": a["rebind"], "mouse": "mouse" in a["bind"], "label": per_lang(a["label"]),
            "keys": key_names(a["bind"]),
            **({"webKeys": key_names(a["bind"]["web"])} if "web" in a["bind"] else {}),
        } for a in acts],
        "pad": [{"id": i, "buttons": b} for i, b in PAD_ROWS],
        "labels": labels,
    }


def write(out, root=None):
    doc = export(root)
    out.mkdir(parents=True, exist_ok=True)
    target = out / "help.json"
    target.write_text(json.dumps(doc, ensure_ascii=False, indent=1), encoding="utf-8")
    return target, doc


def main(out=SITE / "data"):
    try:
        target, doc = write(Path(out))
    except FormatError as e:
        sys.exit(f"help export failed: {e}")
    print(f"{target.name}: {len(doc['actions'])} actions, layouts {', '.join(x['id'] for x in doc['layouts'])}, {len(doc['labels'])} labels")


if __name__ == "__main__":
    main()
