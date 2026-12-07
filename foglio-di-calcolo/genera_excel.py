"""Genera Pasta_Madre_Rinfreschi.xlsx.

Regole e decisioni: vedi SPECIFICHE.md (stessa cartella).
Uso: python3 genera_excel.py
"""
from openpyxl import Workbook
from openpyxl.styles import Alignment, Border, Font, PatternFill, Protection, Side
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.comments import Comment

OUT = "Pasta_Madre_Rinfreschi.xlsx"

FONT = "Arial"
F_TITLE = Font(name=FONT, size=18, bold=True, color="7A4A12")
F_SUB = Font(name=FONT, size=11, italic=True, color="555555")
F_SECTION = Font(name=FONT, size=12, bold=True, color="FFFFFF")
F_HEAD = Font(name=FONT, size=11, bold=True)
F_NORM = Font(name=FONT, size=11)
F_INPUT = Font(name=FONT, size=12, bold=True, color="0000FF")
F_BIG = Font(name=FONT, size=16, bold=True, color="7A4A12")
F_NOTE = Font(name=FONT, size=10, italic=True, color="666666")

FILL_SECTION = PatternFill("solid", fgColor="A0692B")
FILL_INPUT = PatternFill("solid", fgColor="FFF2A8")
FILL_HEAD = PatternFill("solid", fgColor="F3E3CC")
FILL_BIG = PatternFill("solid", fgColor="FBE9D0")

THIN = Side(style="thin", color="BBBBBB")
BOX = Border(left=THIN, right=THIN, top=THIN, bottom=THIN)

G = '#,##0" g"'
PCT = "0%"

CENTER = Alignment(horizontal="center", vertical="center", wrap_text=True)
LEFT = Alignment(horizontal="left", vertical="center", wrap_text=True)
RIGHT = Alignment(horizontal="right", vertical="center")


def cell(ws, ref, value=None, font=F_NORM, fill=None, fmt=None, align=None, border=True):
    c = ws[ref]
    if value is not None:
        c.value = value
    c.font = font
    if fill:
        c.fill = fill
    if fmt:
        c.number_format = fmt
    if align:
        c.alignment = align
    if border:
        c.border = BOX
    return c


def inp(ws, ref, value, fmt=G):
    c = cell(ws, ref, value, F_INPUT, FILL_INPUT, fmt, RIGHT)
    c.protection = Protection(locked=False)
    return c


def section(ws, row, text, first="B", last="H"):
    ws.merge_cells(f"{first}{row}:{last}{row}")
    c = ws[f"{first}{row}"]
    c.value = text
    c.font = F_SECTION
    c.fill = FILL_SECTION
    c.alignment = Alignment(horizontal="left", vertical="center", indent=1)
    ws.row_dimensions[row].height = 22


def label(ws, row, text, first="B", last="E", font=F_NORM):
    ws.merge_cells(f"{first}{row}:{last}{row}")
    c = ws[f"{first}{row}"]
    c.value = text
    c.font = font
    c.alignment = LEFT
    for col in "BCDE"[: "BCDE".index(last) + 1]:
        ws[f"{col}{row}"].border = BOX


def note(ws, ref_range, text):
    ws.merge_cells(ref_range)
    c = ws[ref_range.split(":")[0]]
    c.value = text
    c.font = F_NOTE
    c.alignment = LEFT


def nonneg_validation(ws, rng, pct=False):
    dv = DataValidation(
        type="decimal",
        operator="between",
        formula1="0",
        formula2="1" if pct else "100000",
        allow_blank=True,
        showErrorMessage=True,
        errorTitle="Valore non valido",
        error="Inserisci un numero tra 0% e 100%." if pct else "Inserisci un numero di grammi (0 o più).",
    )
    ws.add_data_validation(dv)
    dv.add(rng)


def rinfreschi_table(ws, top, start_ref):
    """Tabella dei 3 rinfreschi. top = riga intestazione. Ritorna riga dell'ultimo rinfresco."""
    heads = ["Rinfresco", "Prendi (g)", "Togli: scarto (g)", "Rinfresca (g)", "Farina (g)", "Acqua (g)", "Totale ottenuto (g)"]
    for col, h in zip("BCDEFGH", heads):
        cell(ws, f"{col}{top}", h, F_HEAD, FILL_HEAD, align=CENTER)
    ws.row_dimensions[top].height = 32
    for i in range(3):
        r = top + 1 + i
        s = 5 + i  # riga in Impostazioni
        pm = start_ref if i == 0 else f"H{r - 1}"
        cell(ws, f"B{r}", f"{i + 1}° rinfresco", F_HEAD, align=CENTER)
        cell(ws, f"C{r}", f"={pm}", F_NORM, fmt=G, align=RIGHT)
        cell(ws, f"D{r}", f"=MIN(C{r},ROUNDUP(C{r}*Impostazioni!$E${s},0))", F_NORM, fmt=G, align=RIGHT)
        cell(ws, f"E{r}", f"=C{r}-D{r}", F_HEAD, fmt=G, align=RIGHT)
        cell(ws, f"F{r}", f"=ROUNDUP(E{r}*Impostazioni!$C${s}/100,0)", F_NORM, fmt=G, align=RIGHT)
        cell(ws, f"G{r}", f"=ROUNDUP(F{r}*Impostazioni!$D${s},0)", F_NORM, fmt=G, align=RIGHT)
        cell(ws, f"H{r}", f"=E{r}+F{r}+G{r}", F_HEAD, fmt=G, align=RIGHT)
        ws.row_dimensions[r].height = 22
    return top + 3


def setup_cols(ws):
    ws.column_dimensions["A"].width = 3
    for col, w in zip("BCDEFGH", [22, 13, 12, 13, 12, 12, 16]):
        ws.column_dimensions[col].width = w
    ws.sheet_view.showGridLines = False
    ws.page_setup.orientation = "portrait"
    ws.page_setup.fitToWidth = 1
    ws.page_setup.fitToHeight = 0
    ws.sheet_properties.pageSetUpPr.fitToPage = True


def protect(ws):
    ws.protection.sheet = True  # senza password: si toglie da Revisione > Rimuovi protezione
    ws.protection.formatColumns = False
    ws.protection.formatRows = False


wb = Workbook()

# ---------------------------------------------------------------- Impostazioni
st = wb.active
st.title = "Impostazioni"
wb.remove(st)
ws = wb.create_sheet("Rinfreschi")
st = wb.create_sheet("Quanta ne avrò")
imp = wb.create_sheet("Impostazioni")

setup_cols(imp)
imp.column_dimensions["B"].width = 18
imp.column_dimensions["C"].width = 22
imp.column_dimensions["D"].width = 20
imp.column_dimensions["E"].width = 20
imp.column_dimensions["F"].width = 20
cell(imp, "B1", "Impostazioni dei rinfreschi", F_TITLE, border=False)
note(imp, "B2:G2", "Di solito non si toccano. Cambiale solo se cambi le proporzioni dei rinfreschi.")
for col, h in zip("BCDEF", ["Rinfresco", "Farina ogni 100 g di pasta madre (g)", "Acqua (% sulla farina)", "Scarto prima del rinfresco (%)", "Moltiplicatore (quanto cresce)"]):
    cell(imp, f"{col}4", h, F_HEAD, FILL_HEAD, align=CENTER)
imp.row_dimensions[4].height = 46
for i, acqua in enumerate([0.35, 0.40, 0.40]):
    r = 5 + i
    cell(imp, f"B{r}", f"{i + 1}° rinfresco", F_HEAD, align=CENTER)
    inp(imp, f"C{r}", 90, G)
    inp(imp, f"D{r}", acqua, PCT)
    inp(imp, f"E{r}", 0, PCT)
    cell(imp, f"F{r}", f"=(1-E{r})*(1+C{r}/100*(1+D{r}))", F_NORM, fmt='0.000"×"', align=RIGHT)
label(imp, 9, "Moltiplicatore totale dei 3 rinfreschi", "B", "E", F_HEAD)
cell(imp, "F9", "=F5*F6*F7", F_HEAD, fmt='0.000"×"', align=RIGHT)
note(imp, "B11:G15",
     "Esempio: con 90 g di farina e acqua al 35%, ogni 100 g di pasta madre diventano 100 + 90 + 31,5 = 221,5 g "
     "(moltiplicatore 2,215). Farina e acqua vengono sempre arrotondate al grammo PER ECCESSO, così la pasta madre "
     "ottenuta non è mai meno di quella che serve. SCARTO: la parte di pasta madre che si perde prima di ogni "
     "rinfresco (nell'acqua, o la parte secca in alto). Si toglie prima di aggiungere farina e acqua, arrotondata per "
     "eccesso. Se usi lo scarto puoi abbassare il margine finale nel foglio Rinfreschi.")
imp.row_dimensions[11].height = 18
nonneg_validation(imp, "C5:C7")
nonneg_validation(imp, "D5:D7", pct=True)
nonneg_validation(imp, "E5:E7", pct=True)
protect(imp)

# ---------------------------------------------------------------- Rinfreschi
setup_cols(ws)
cell(ws, "B1", "Pasta madre: quanta rinfrescarne", F_TITLE, border=False)
note(ws, "B2:G2", "Compila solo le caselle GIALLE. Tutto il resto si calcola da solo.")
ws.row_dimensions[1].height = 30

section(ws, 4, "1.  IMPASTI DI OGGI: quanta pasta madre serve per ognuno")
cell(ws, "B5", "Impasto", F_HEAD, FILL_HEAD, align=CENTER)
ws.merge_cells("B5:E5")
for col in "CDE":
    ws[f"{col}5"].border = BOX
cell(ws, "F5", "", F_HEAD, FILL_HEAD)
ws.merge_cells("F5:G5")
cell(ws, "F5", "Pasta madre (g)", F_HEAD, FILL_HEAD, align=CENTER)
ws["G5"].border = BOX
N_IMPASTI = 12
FIRST, LAST = 6, 6 + N_IMPASTI - 1
esempio = {0: ("Esempio: panettone (cancellalo e scrivi i tuoi)", 1450)}
for i in range(N_IMPASTI):
    r = FIRST + i
    nome, g = esempio.get(i, (None, None))
    ws.merge_cells(f"B{r}:E{r}")
    c = cell(ws, f"B{r}", nome, F_INPUT, FILL_INPUT, align=LEFT)
    c.protection = Protection(locked=False)
    for col in "CDE":
        ws[f"{col}{r}"].border = BOX
    ws.merge_cells(f"F{r}:G{r}")
    inp(ws, f"F{r}", g)
    ws[f"G{r}"].border = BOX
nonneg_validation(ws, f"F{FIRST}:F{LAST}")
R_TOT = LAST + 1
label(ws, R_TOT, "Totale pasta madre per gli impasti", font=F_HEAD)
ws.merge_cells(f"F{R_TOT}:G{R_TOT}")
cell(ws, f"F{R_TOT}", f"=SUM(F{FIRST}:F{LAST})", F_HEAD, FILL_HEAD, G, RIGHT)
ws[f"G{R_TOT}"].border = BOX

r = R_TOT + 2
section(ws, r, "2.  RISERVA E SICUREZZA")
R_RIS, R_MARG, R_HO = r + 1, r + 2, r + 3
label(ws, R_RIS, "Riserva da tenere per domani (g)")
label(ws, R_MARG, "Margine finale (pasta che resta in ciotola dopo l'ultimo rinfresco)")
label(ws, R_HO, "Pasta madre che ho adesso (riserva di ieri) — facoltativo")
for rr, val, fmt in [(R_RIS, 300, G), (R_MARG, 0.03, PCT), (R_HO, None, G)]:
    ws.merge_cells(f"F{rr}:G{rr}")
    inp(ws, f"F{rr}", val, fmt)
    ws[f"G{rr}"].border = BOX
nonneg_validation(ws, f"F{R_RIS}")
nonneg_validation(ws, f"F{R_HO}")
nonneg_validation(ws, f"F{R_MARG}", pct=True)
ws[f"F{R_MARG}"].comment = Comment("3% proposto all'inizio. Puoi metterlo a 0% se non vuoi margine. Lo scarto di ogni rinfresco si imposta nel foglio Impostazioni.", "Calcolo")

r = R_HO + 2
section(ws, r, "3.  RISULTATO")
R_TARGET, R_START, R_CHECK = r + 1, r + 2, r + 3
label(ws, R_TARGET, "Pasta madre da avere dopo il 3° rinfresco (impasti + riserva + margine)")
ws.merge_cells(f"F{R_TARGET}:G{R_TARGET}")
cell(ws, f"F{R_TARGET}", f"=ROUNDUP((F{R_TOT}+F{R_RIS})*(1+F{R_MARG}),0)", F_HEAD, fmt=G, align=RIGHT)
ws[f"G{R_TARGET}"].border = BOX
ws.row_dimensions[R_TARGET].height = 30

ws.merge_cells(f"B{R_START}:E{R_START}")
cell(ws, f"B{R_START}", "PASTA MADRE DA RINFRESCARE AL 1° RINFRESCO", F_BIG, FILL_BIG, align=LEFT)
for col in "CDE":
    ws[f"{col}{R_START}"].border = BOX
    ws[f"{col}{R_START}"].fill = FILL_BIG
ws.merge_cells(f"F{R_START}:G{R_START}")
cell(ws, f"F{R_START}", "=Calcoli!$C$11", F_BIG, FILL_BIG, G, RIGHT)
ws[f"G{R_START}"].border = BOX
ws.row_dimensions[R_START].height = 36

ws.merge_cells(f"B{R_CHECK}:G{R_CHECK}")
cell(ws, f"B{R_CHECK}",
     f'=IF(F{R_HO}="","(Se scrivi quanta pasta madre hai adesso, qui ti dico se basta.)",'
     f'IF(F{R_HO}>=F{R_START},"OK, basta! Avanzano "&(F{R_HO}-F{R_START})&" g che non servono.",'
     f'"ATTENZIONE: non basta, mancano "&(F{R_START}-F{R_HO})&" g. Riduci gli impasti o la riserva."))',
     F_HEAD, align=LEFT)
ws.row_dimensions[R_CHECK].height = 24

r = R_CHECK + 2
section(ws, r, "4.  I TRE RINFRESCHI: cosa pesare")
R_TAB = r + 1
R_LAST = rinfreschi_table(ws, R_TAB, f"F{R_START}")
note(ws, f"B{R_LAST + 1}:G{R_LAST + 1}",
     "Ad ogni rinfresco si usa TUTTA la pasta madre ottenuta dal rinfresco prima. Grammi arrotondati per eccesso.")

r = R_LAST + 3
section(ws, r, "5.  DOPO IL 3° RINFRESCO: dividi così")
rows = [
    ("Per gli impasti", f"=F{R_TOT}"),
    ("Riserva per domani (a temperatura ambiente)", f"=F{R_RIS}"),
    ("Avanzo di sicurezza", f"=H{R_LAST}-F{R_TOT}-F{R_RIS}"),
]
for k, (txt, f) in enumerate(rows):
    rr = r + 1 + k
    label(ws, rr, txt)
    ws.merge_cells(f"F{rr}:G{rr}")
    cell(ws, f"F{rr}", f, F_NORM, fmt=G, align=RIGHT)
    ws[f"G{rr}"].border = BOX
rr = r + 4
label(ws, rr, "Totale ottenuto al 3° rinfresco", font=F_HEAD)
ws.merge_cells(f"F{rr}:G{rr}")
cell(ws, f"F{rr}", f"=H{R_LAST}", F_HEAD, FILL_HEAD, G, RIGHT)
ws[f"G{rr}"].border = BOX

rr += 2
ws.merge_cells(f"B{rr}:G{rr + 1}")
cell(ws, f"B{rr}",
     f'="Con la riserva di "&F{R_RIS}&" g, domani potrai impastare al massimo circa "&'
     f'MAX(0,ROUNDDOWN(F{R_RIS}*Impostazioni!$F$9/(1+F{R_MARG})-F{R_RIS},0))&'
     f'" g di pasta madre (tenendo di nuovo la stessa riserva). Se domani ti serve di più, aumenta la riserva."',
     F_NOTE, align=LEFT, border=False)
ws.row_dimensions[rr].height = 20
protect(ws)

# ---------------------------------------------------------------- Quanta ne avrò
setup_cols(st)
cell(st, "B1", "Ho questa pasta madre: quanta ne avrò?", F_TITLE, border=False)
note(st, "B2:G2", "Calcolo al contrario. Compila solo le caselle GIALLE.")
st.row_dimensions[1].height = 30
section(st, 4, "1.  COSA HAI")
for rr, txt, val, fmt in [
    (5, "Pasta madre che rinfresco al 1° rinfresco (g)", 158, G),
    (6, "Riserva da tenere per domani (g)", 300, G),
    (7, "Margine finale", 0.03, PCT),
]:
    label(st, rr, txt)
    st.merge_cells(f"F{rr}:G{rr}")
    inp(st, f"F{rr}", val, fmt)
    st[f"G{rr}"].border = BOX
nonneg_validation(st, "F5:F6")
nonneg_validation(st, "F7", pct=True)

section(st, 9, "2.  I TRE RINFRESCHI: cosa pesare")
L = rinfreschi_table(st, 10, "F5")

section(st, L + 2, "3.  RISULTATO")
res = [
    ("Totale ottenuto al 3° rinfresco", f"=H{L}", F_HEAD),
    ("Riserva per domani", "=F6", F_NORM),
    ("Avanzo di sicurezza", f"=H{L}-F6-F{L + 6}", F_NORM),
]
for k, (txt, f, fnt) in enumerate(res):
    rr = L + 3 + k
    label(st, rr, txt, font=fnt)
    st.merge_cells(f"F{rr}:G{rr}")
    cell(st, f"F{rr}", f, fnt, fmt=G, align=RIGHT)
    st[f"G{rr}"].border = BOX
rr = L + 6
st.merge_cells(f"B{rr}:E{rr}")
cell(st, f"B{rr}", "PASTA MADRE DISPONIBILE PER GLI IMPASTI", F_BIG, FILL_BIG, align=LEFT)
for col in "CDE":
    st[f"{col}{rr}"].border = BOX
    st[f"{col}{rr}"].fill = FILL_BIG
st.merge_cells(f"F{rr}:G{rr}")
cell(st, f"F{rr}", f"=MAX(0,ROUNDDOWN(H{L}/(1+F7)-F6,0))", F_BIG, FILL_BIG, G, RIGHT)
st[f"G{rr}"].border = BOX
st.row_dimensions[rr].height = 36
st.merge_cells(f"B{rr + 1}:G{rr + 1}")
cell(st, f"B{rr + 1}",
     f'=IF(H{L}/(1+F7)<F6,"ATTENZIONE: non basta nemmeno per la riserva di domani.","")',
     F_HEAD, align=LEFT, border=False)
protect(st)

# ---------------------------------------------------------------- Calcoli (nascosto)
# Partenza = ROUNDUP(obiettivo / moltiplicatore), poi +1 g finché l'ultimo rinfresco arriva all'obiettivo:
# con lo scarto (tolto e arrotondato per eccesso) possono mancare un paio di grammi. Si provano 4 candidati.
calc = wb.create_sheet("Calcoli")
calc.sheet_state = "hidden"
calc["B1"] = "Calcoli di servizio per la pasta madre di partenza (foglio nascosto, non modificare)"
calc["B2"] = "Obiettivo"
calc["C2"] = f"=Rinfreschi!F{R_TARGET}"
calc["B3"] = "Partenza base"
calc["C3"] = "=IF(Impostazioni!$F$9>0,ROUNDUP(C2/Impostazioni!$F$9,0),0)"
for k in range(4):
    r = 5 + k
    calc[f"B{r}"] = f"Candidato +{k}"
    calc[f"C{r}"] = f"=C3+{k}"
    prev = f"C{r}"
    col = 4  # D
    for j in range(3):
        s_ = 5 + j
        L = lambda c: chr(64 + c)
        presa, scarto, usata, farina, acqua, tot = (L(col + n) for n in range(6))
        calc[f"{presa}{r}"] = f"={prev}"
        calc[f"{scarto}{r}"] = f"=MIN({presa}{r},ROUNDUP({presa}{r}*Impostazioni!$E${s_},0))"
        calc[f"{usata}{r}"] = f"={presa}{r}-{scarto}{r}"
        calc[f"{farina}{r}"] = f"=ROUNDUP({usata}{r}*Impostazioni!$C${s_}/100,0)"
        calc[f"{acqua}{r}"] = f"=ROUNDUP({farina}{r}*Impostazioni!$D${s_},0)"
        calc[f"{tot}{r}"] = f"={usata}{r}+{farina}{r}+{acqua}{r}"
        prev = f"{tot}{r}"
        col += 6
    calc[f"{chr(64 + col)}{r}"] = f"={prev}"  # totale finale del candidato
FIN = chr(64 + col)
calc["B11"] = "Partenza scelta"
calc["C11"] = f"=IF({FIN}5>=C2,C5,IF({FIN}6>=C2,C6,IF({FIN}7>=C2,C7,C8)))"
protect(calc)

wb.active = 0
wb.calculation.fullCalcOnLoad = True
wb.save(OUT)
print("salvato", OUT)
