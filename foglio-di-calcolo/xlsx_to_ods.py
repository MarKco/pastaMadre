"""Converte Pasta_Madre_Rinfreschi.xlsx in Pasta_Madre_Rinfreschi.ods (LibreOffice).

Non serve LibreOffice installato: scrive direttamente il formato ODF.
- formule tradotte in OpenFormula (of:=..., riferimenti [.A1], separatore ;)
- valori pre-calcolati con la libreria `formulas` (il file è già corretto all'apertura)
- stili, celle unite, larghezze, protezione foglio, convalide, commenti

Uso: python3 xlsx_to_ods.py   (dopo genera_excel.py)
"""
import re
import zipfile
from xml.sax.saxutils import escape, quoteattr

import formulas
from openpyxl import load_workbook
from openpyxl.formula.tokenizer import Tokenizer

SRC = "Pasta_Madre_Rinfreschi.xlsx"
OUT = "Pasta_Madre_Rinfreschi.ods"

# ------------------------------------------------------------------ valori calcolati
_model = formulas.ExcelModel().loads(SRC).finish()
_sol = _model.calculate()
VALUES = {}
for k, v in _sol.items():
    m = re.match(r"^'\[[^\]]+\](.+)'!([A-Z]+\d+)$", k)
    if m:
        val = v.value[0][0] if hasattr(v, "value") else v
        VALUES[(m.group(1).upper(), m.group(2))] = val


def computed(sheet, ref):
    v = VALUES.get((sheet.upper(), ref))
    if v is None:
        return None
    try:
        import numpy as np
        if isinstance(v, np.generic):
            v = v.item()
    except ImportError:
        pass
    if type(v).__name__ in ("XlError", "Token") or str(v) == "empty":
        return ""
    return v


# ------------------------------------------------------------------ formule
REF_RE = re.compile(r"^(?:(?P<sheet>'[^']+'|[^!]+)!)?(?P<a>\$?[A-Z]+\$?\d+)(?::(?P<b>\$?[A-Z]+\$?\d+))?$")


def conv_ref(r):
    m = REF_RE.match(r)
    if not m:
        return r
    sh = m.group("sheet")
    pre = f"${sh}." if sh else "."
    out = f"[{pre}{m.group('a')}"
    if m.group("b"):
        out += f":.{m.group('b')}"
    return out + "]"


def conv_formula(f):
    tok = Tokenizer(f)
    parts = []
    for t in tok.items:
        if t.type == "OPERAND" and t.subtype == "RANGE":
            parts.append(conv_ref(t.value))
        elif t.type == "SEP" and t.subtype == "ARG":
            parts.append(";")
        else:
            parts.append(t.value)
    return "of:=" + "".join(parts)


# ------------------------------------------------------------------ stili
NUMFMT = {
    '#,##0" g"': ("N_G", '<number:number-style style:name="N_G"><number:number number:decimal-places="0" number:min-decimal-places="0" number:min-integer-digits="1" number:grouping="true"/><number:text> g</number:text></number:number-style>'),
    "0%": ("N_PCT", '<number:percentage-style style:name="N_PCT"><number:number number:decimal-places="0" number:min-decimal-places="0" number:min-integer-digits="1"/><number:text>%</number:text></number:percentage-style>'),
    '0.000"×"': ("N_X", '<number:number-style style:name="N_X"><number:number number:decimal-places="3" number:min-decimal-places="3" number:min-integer-digits="1"/><number:text>×</number:text></number:number-style>'),
}

_styles = {}


def color(c):
    if c is None or c.rgb is None or not isinstance(c.rgb, str):
        return None
    return "#" + c.rgb[-6:]


def style_for(c):
    f, fill, al, b = c.font, c.fill, c.alignment, c.border
    bg = color(fill.fgColor) if fill and fill.fill_type == "solid" else None
    has_border = bool(b and b.left and b.left.style)
    key = (
        f.name, f.sz, f.b, f.i, color(f.color), bg, has_border,
        al.horizontal, al.vertical, al.wrap_text, al.indent,
        c.number_format, c.protection.locked,
    )
    if key in _styles:
        return _styles[key][0]
    name = f"ce{len(_styles) + 1}"
    cell_p = []
    if bg:
        cell_p.append(f'fo:background-color="{bg}"')
    if has_border:
        cell_p.append('fo:border="0.5pt solid #BBBBBB"')
    va = {"center": "middle", "top": "top", "bottom": "bottom"}.get(al.vertical)
    if va:
        cell_p.append(f'style:vertical-align="{va}"')
    if al.wrap_text:
        cell_p.append('fo:wrap-option="wrap"')
    cell_p.append(f'style:cell-protect="{"protected" if c.protection.locked else "none"}"')
    if al.horizontal:
        cell_p.append('style:text-align-source="fix"')
    par_p = []
    ha = {"center": "center", "left": "start", "right": "end"}.get(al.horizontal)
    if ha:
        par_p.append(f'fo:text-align="{ha}"')
    if al.indent:
        par_p.append(f'fo:margin-left="{al.indent * 0.3:.2f}cm"')
    txt_p = [f'style:font-name="{f.name}"', f'fo:font-size="{f.sz}pt"']
    if f.b:
        txt_p.append('fo:font-weight="bold"')
    if f.i:
        txt_p.append('fo:font-style="italic"')
    fc = color(f.color)
    if fc:
        txt_p.append(f'fo:color="{fc}"')
    ds = ""
    if c.number_format in NUMFMT:
        ds = f' style:data-style-name="{NUMFMT[c.number_format][0]}"'
    xml = (
        f'<style:style style:name="{name}" style:family="table-cell" style:parent-style-name="Default"{ds}>'
        f'<style:table-cell-properties {" ".join(cell_p)}/>'
        + (f'<style:paragraph-properties {" ".join(par_p)}/>' if par_p else "")
        + f'<style:text-properties {" ".join(txt_p)}/></style:style>'
    )
    _styles[key] = (name, xml)
    return name


# ------------------------------------------------------------------ contenuto
wb = load_workbook(SRC)
col_styles, row_styles, validations, tables = [], [], [], []


def col_letter_to_idx(s):
    n = 0
    for ch in s:
        n = n * 26 + ord(ch) - 64
    return n


def expand(sqref):
    out = []
    for part in str(sqref).split():
        m = re.match(r"([A-Z]+)(\d+)(?::([A-Z]+)(\d+))?", part)
        c1, r1 = col_letter_to_idx(m.group(1)), int(m.group(2))
        c2, r2 = (col_letter_to_idx(m.group(3)), int(m.group(4))) if m.group(3) else (c1, r1)
        for r in range(r1, r2 + 1):
            for c in range(c1, c2 + 1):
                out.append((r, c))
    return out


for ws in wb.worksheets:
    # convalide
    val_of = {}
    for dv in ws.data_validations.dataValidation:
        vname = f"val{len(validations) + 1}"
        # ODF: argomenti separati da VIRGOLA (con ";" ONLYOFFICE legge male la condizione e rifiuta ogni valore)
        cond = f"of:cell-content-is-decimal-number() and cell-content-is-between({dv.formula1},{dv.formula2})"
        validations.append(
            f'<table:content-validation table:name="{vname}" table:condition={quoteattr(cond)} table:allow-empty-cell="true">'
            f'<table:error-message table:title={quoteattr(dv.errorTitle or "")} table:display="true" table:message-type="stop">'
            f"<text:p>{escape(dv.error or '')}</text:p></table:error-message></table:content-validation>"
        )
        for rc in expand(dv.sqref):
            val_of[rc] = vname

    # unioni
    span, covered = {}, set()
    for mr in ws.merged_cells.ranges:
        span[(mr.min_row, mr.min_col)] = (mr.max_row - mr.min_row + 1, mr.max_col - mr.min_col + 1)
        for r in range(mr.min_row, mr.max_row + 1):
            for c in range(mr.min_col, mr.max_col + 1):
                if (r, c) != (mr.min_row, mr.min_col):
                    covered.add((r, c))

    max_r, max_c = ws.max_row, ws.max_column
    stile_tabella = "ta2" if ws.sheet_state == "hidden" else "ta1"
    out = [f'<table:table table:name={quoteattr(ws.title)} table:style-name="{stile_tabella}"'
           + (' table:protected="true"' if ws.protection.sheet else "") + ">"]
    for ci in range(1, max_c + 1):
        letter = chr(64 + ci)
        w = ws.column_dimensions[letter].width or 10
        cname = f"co{len(col_styles) + 1}"
        col_styles.append(f'<style:style style:name="{cname}" style:family="table-column"><style:table-column-properties style:column-width="{w * 0.21:.2f}cm"/></style:style>')
        out.append(f'<table:table-column table:style-name="{cname}" table:default-cell-style-name="Default"/>')

    for r in range(1, max_r + 1):
        h = ws.row_dimensions[r].height
        rattr = ""
        if h:
            rname = f"ro{len(row_styles) + 1}"
            row_styles.append(f'<style:style style:name="{rname}" style:family="table-row"><style:table-row-properties style:row-height="{h}pt" style:use-optimal-row-height="false"/></style:style>')
            rattr = f' table:style-name="{rname}"'
        out.append(f"<table:table-row{rattr}>")
        for c in range(1, max_c + 1):
            cell = ws.cell(r, c)
            st = style_for(cell)
            attrs = [f'table:style-name="{st}"']
            if (r, c) in val_of:
                attrs.append(f'table:content-validation-name="{val_of[(r, c)]}"')
            if (r, c) in covered:
                out.append(f'<table:covered-table-cell {" ".join(attrs)}/>')
                continue
            if (r, c) in span:
                rs, cs = span[(r, c)]
                if rs > 1:
                    attrs.append(f'table:number-rows-spanned="{rs}"')
                if cs > 1:
                    attrs.append(f'table:number-columns-spanned="{cs}"')
            v = cell.value
            text = None
            if isinstance(v, str) and v.startswith("="):
                attrs.append(f"table:formula={quoteattr(conv_formula(v))}")
                cv = computed(ws.title, cell.coordinate)
                if isinstance(cv, (int, float)) and not isinstance(cv, bool):
                    vt = "percentage" if cell.number_format == "0%" else "float"
                    attrs.append(f'office:value-type="{vt}" office:value="{cv}"')
                    text = str(cv)
                else:
                    cv = "" if cv is None else str(cv)
                    attrs.append(f'office:value-type="string" office:string-value={quoteattr(cv)}')
                    text = cv
            elif isinstance(v, (int, float)):
                vt = "percentage" if cell.number_format == "0%" else "float"
                attrs.append(f'office:value-type="{vt}" office:value="{v}"')
                text = str(v)
            elif v is not None:
                attrs.append('office:value-type="string"')
                text = str(v)
            inner = ""
            if cell.comment:
                inner += (f'<office:annotation><dc:creator>{escape(cell.comment.author or "")}</dc:creator>'
                          f"<text:p>{escape(cell.comment.text)}</text:p></office:annotation>")
            if text not in (None, ""):
                inner += f"<text:p>{escape(text)}</text:p>"
            out.append(f'<table:table-cell {" ".join(attrs)}>{inner}</table:table-cell>')
        out.append("</table:table-row>")
    out.append("</table:table>")
    tables.append("".join(out))

NS = (
    'xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" '
    'xmlns:style="urn:oasis:names:tc:opendocument:xmlns:style:1.0" '
    'xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0" '
    'xmlns:table="urn:oasis:names:tc:opendocument:xmlns:table:1.0" '
    'xmlns:fo="urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0" '
    'xmlns:number="urn:oasis:names:tc:opendocument:xmlns:datastyle:1.0" '
    'xmlns:svg="urn:oasis:names:tc:opendocument:xmlns:svg-compatible:1.0" '
    'xmlns:dc="http://purl.org/dc/elements/1.1/" '
    'xmlns:meta="urn:oasis:names:tc:opendocument:xmlns:meta:1.0" '
    'xmlns:config="urn:oasis:names:tc:opendocument:xmlns:config:1.0" '
    'xmlns:of="urn:oasis:names:tc:opendocument:xmlns:of:1.2" '
    'office:version="1.3"'
)
FONTS = '<office:font-face-decls><style:font-face style:name="Arial" svg:font-family="Arial" style:font-family-generic="swiss"/></office:font-face-decls>'

content = (
    '<?xml version="1.0" encoding="UTF-8"?>'
    f"<office:document-content {NS}>{FONTS}<office:automatic-styles>"
    '<style:style style:name="ta1" style:family="table"><style:table-properties table:display="true"/></style:style><style:style style:name="ta2" style:family="table"><style:table-properties table:display="false"/></style:style>'
    + "".join(col_styles) + "".join(row_styles) + "".join(x for _, x in _styles.values())
    + "</office:automatic-styles><office:body><office:spreadsheet>"
    + "<table:content-validations>" + "".join(validations) + "</table:content-validations>"
    + "".join(tables)
    + "</office:spreadsheet></office:body></office:document-content>"
)

styles = (
    '<?xml version="1.0" encoding="UTF-8"?>'
    f"<office:document-styles {NS}>{FONTS}<office:styles>"
    + "".join(x for _, x in NUMFMT.values())
    + '<style:style style:name="Default" style:family="table-cell"><style:text-properties style:font-name="Arial" fo:font-size="11pt"/></style:style>'
    "</office:styles></office:document-styles>"
)

first = wb.worksheets[0].title
settings = (
    '<?xml version="1.0" encoding="UTF-8"?>'
    f"<office:document-settings {NS}><office:settings>"
    '<config:config-item-set config:name="ooo:view-settings"><config:config-item-map-indexed config:name="Views"><config:config-item-map-entry>'
    '<config:config-item config:name="ViewId" config:type="string">view1</config:config-item>'
    f'<config:config-item config:name="ActiveTable" config:type="string">{escape(first)}</config:config-item>'
    '<config:config-item config:name="ShowGrid" config:type="boolean">false</config:config-item>'
    "</config:config-item-map-entry></config:config-item-map-indexed></config:config-item-set>"
    "</office:settings></office:document-settings>"
)

meta = (
    '<?xml version="1.0" encoding="UTF-8"?>'
    f"<office:document-meta {NS}><office:meta><meta:generator>pasta-madre xlsx_to_ods.py</meta:generator>"
    "<dc:title>Pasta madre: rinfreschi</dc:title></office:meta></office:document-meta>"
)

manifest = (
    '<?xml version="1.0" encoding="UTF-8"?>'
    '<manifest:manifest xmlns:manifest="urn:oasis:names:tc:opendocument:xmlns:manifest:1.0" manifest:version="1.3">'
    '<manifest:file-entry manifest:full-path="/" manifest:media-type="application/vnd.oasis.opendocument.spreadsheet"/>'
    '<manifest:file-entry manifest:full-path="content.xml" manifest:media-type="text/xml"/>'
    '<manifest:file-entry manifest:full-path="styles.xml" manifest:media-type="text/xml"/>'
    '<manifest:file-entry manifest:full-path="settings.xml" manifest:media-type="text/xml"/>'
    '<manifest:file-entry manifest:full-path="meta.xml" manifest:media-type="text/xml"/>'
    "</manifest:manifest>"
)

with zipfile.ZipFile(OUT, "w") as z:
    z.writestr(zipfile.ZipInfo("mimetype"), "application/vnd.oasis.opendocument.spreadsheet", compress_type=zipfile.ZIP_STORED)
    for name, data in [("content.xml", content), ("styles.xml", styles), ("settings.xml", settings),
                       ("meta.xml", meta), ("META-INF/manifest.xml", manifest)]:
        z.writestr(name, data, compress_type=zipfile.ZIP_DEFLATED)
print("salvato", OUT)
