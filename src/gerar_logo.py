"""Vetoriza a logo da Impera Incorporações a partir das medidas tiradas dos prints oficiais.
Gera: icone (arco + colunas), logo horizontal (ícone + IMPERA® + INCORPORAÇÕES) e as partes
separadas (para a animação da abertura). Coordenadas em px do print ampliado 4x (logo) e
px do print do ícone."""
import json, sys
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

OURO = '#b3a477'
MARFIM = '#ece8df'

# ---------------- ícone (coordenadas do print do ícone) ----------------
A = 218.25  # eixo de simetria

def espelhar(pts):
    return [(2 * A - x, y) for x, y in pts]

ARCO_EXT = 'M102.1,283.2 V155.4 A115.875,128.9 0 0 1 333.85,155.4 V283.2 Z'
ARCO_INT = 'M111.1,273 V155.4 A106.9,119.05 0 0 1 324.9,155.4 V273 Z'

COL_C = ('M187.5,94.5 H205 V97 H211.5 V94.5 H225 V97 H231.5 V94.5 H249 V97.5 '
         'C233,98.5 227.5,104 227.5,116 V204 C227.5,215 232,221.5 240.5,221.5 '
         'H196 C204.5,221.5 209,215 209,204 V116 C209,104 203.5,98.5 187.5,97.5 Z')
COL_E = ('M147,113 H157 V115.5 H164 V113 H177 V115.5 H184 V113 H187.5 V247.5 H155 '
         'C162,247.5 169,240 169,226 V140 C169,122 158,116.5 147,115.5 Z')

def espelhar_path(d):
    # espelha um path com comandos absolutos M H V C Z em torno do eixo A
    import re
    out, toks = [], re.findall(r'[MCHVZ]|-?[\d.]+', d)
    i = 0
    while i < len(toks):
        t = toks[i]
        if t in 'MC':
            out.append(t); i += 1
            continue
        if t == 'H':
            out.append('H'); out.append(f'{2 * A - float(toks[i + 1]):g}'); i += 2; continue
        if t == 'V':
            out.append('V'); out.append(toks[i + 1]); i += 2; continue
        if t == 'Z':
            out.append('Z'); i += 1; continue
        # par de coordenadas
        x, y = float(toks[i]), float(toks[i + 1])
        out.append(f'{2 * A - x:g},{y:g}'); i += 2
    return ' '.join(out)

COL_D = espelhar_path(COL_E)

ICONE_VB = (98, 22, 240, 266)

def icone_svg(cor_arco=OURO, cor_col=OURO, ids=False):
    i = (lambda n: f' id="{n}"') if ids else (lambda n: '')
    return (f'<g{i("arco")} fill="none" stroke="{cor_arco}">'
            f'<path{i("arco-ext")} d="{ARCO_EXT}" stroke-width="2.9"/>'
            f'<path{i("arco-int")} d="{ARCO_INT}" stroke-width="2.6"/></g>'
            f'<g{i("colunas")} fill="{cor_col}">'
            f'<path{i("col-e")} d="{COL_E}"/><path{i("col-c")} d="{COL_C}"/><path{i("col-d")} d="{COL_D}"/></g>')

# ---------------- IMPERA (coordenadas do print da logo ampliado 4x) ----------------
YT, YB, ST, R = 60.0, 202.0, 3.6, 7.0

def haste(x0, x1, tl=0, tr=0, bl=0, br=0, yt=YT, yb=YB):
    """Haste vertical com serifas com concordância (bracket)."""
    p = [f'M{x0 - tl:g},{yt:g}', f'H{x1 + tr:g}']
    if tr:
        p += [f'V{yt + ST:g}', f'H{x1 + min(R, tr):g}', f'Q{x1:g},{yt + ST:g} {x1:g},{yt + ST + R:g}']
    p += [f'V{yb - ST - (R if br else 0):g}']
    if br:
        p += [f'Q{x1:g},{yb - ST:g} {x1 + min(R, br):g},{yb - ST:g}', f'H{x1 + br:g}']
    p += [f'V{yb:g}', f'H{x0 - bl:g}']
    if bl:
        p += [f'V{yb - ST:g}', f'H{x0 - min(R, bl):g}', f'Q{x0:g},{yb - ST:g} {x0:g},{yb - ST - R:g}']
    p += [f'V{yt + ST + (R if tl else 0):g}']
    if tl:
        p += [f'Q{x0:g},{yt + ST:g} {x0 - min(R, tl):g},{yt + ST:g}', f'H{x0 - tl:g}']
    p.append('Z')
    return ' '.join(p)

def poli(pts):
    return 'M' + ' L'.join(f'{x:g},{y:g}' for x, y in pts) + ' Z'

def rect(x0, y0, x1, y1):
    return poli([(x0, y0), (x1, y0), (x1, y1), (x0, y1)])

def bojo(x, top, dir_ext, dir_int, base_ext, base_int, larg):
    """Bojo de P/R: anel com fio fino em cima e embaixo e parte grossa à direita."""
    xe, xi = dir_ext, dir_int
    mid = (top + base_ext) / 2
    ext = (f'M{x:g},{top:g} H{x + larg:g} C{xe - 4:g},{top:g} {xe:g},{top + 14:g} {xe:g},{mid:g} '
           f'C{xe:g},{base_ext - 15:g} {xe - 16:g},{base_ext:g} {x + larg - 2:g},{base_ext:g} H{x:g} Z')
    ti = top + ST
    midi = (ti + base_int) / 2
    inn = (f'M{x:g},{ti:g} H{x + larg - 2:g} C{xi - 4:g},{ti:g} {xi:g},{ti + 13:g} {xi:g},{midi:g} '
           f'C{xi:g},{base_int - 13:g} {xi - 10:g},{base_int:g} {x + larg - 4:g},{base_int:g} H{x:g} Z')
    return ext + ' ' + inn

LETRAS = {
    'I': [haste(360, 374, 8, 8, 9, 8)],
    'M': [
        haste(405, 408.2, 6, 0, 7, 9),
        poli([(400, YT), (421, YT), (459.5, 196), (455.5, YB), (451.5, 196)]),
        poli([(453, 198), (457.5, 198), (505, 66), (502, 63)]),
        haste(502, 516, 0, 7, 8, 8),
    ],
    'P': [haste(549, 563, 7, 0, 7, 9), bojo(563, YT, 629, 615, 132, 128.4, 26)],
    'E': [
        haste(648, 663, 7, 0, 8, 0),
        rect(663, YT, 717, YT + ST), poli([(711, YT), (718, YT), (718.5, 78), (716, 78)]),
        rect(663, 132, 701, 132 + ST), poli([(697.5, 123), (701.5, 123), (702.5, 144), (697.5, 144)]),
        rect(663, YB - ST, 723, YB), poli([(716, YB), (723.5, YB), (723.5, 184), (721, 184)]),
    ],
    'R': [
        haste(743, 757, 7, 0, 8, 8), bojo(757, YT, 823, 809, 131, 127.4, 27),
        poli([(761, 127.5), (777, 127.5), (819, YB - ST), (803, YB - ST)]),
        haste(803.5, 819.5, 0, 0, 3, 6, yt=YB - 6),
    ],
    'A': [
        poli([(875, YT), (889, YT), (929.5, YB - ST), (912.5, YB - ST)]),
        poli([(875.5, 62), (879, 62), (846, YB - ST), (843, YB - ST)]),
        rect(859, 132, 905, 132 + ST),
        rect(835, YB - ST, 855, YB), rect(905, YB - ST, 937, YB),
    ],
}
# pequenas correções: pés de R e serifas de E presas na haste
REG = ('<g fill="none" stroke-width="1.1"><circle cx="918" cy="61.5" r="5.2"/>'
       '<path d="M916.4,64.6 V58.4 H918.6 A1.55,1.55 0 0 1 918.6,61.5 H916.4 M918.4,61.5 L920.2,64.6"/></g>')

# ---------------- INCORPORAÇÕES (Cardo, convertido em curvas) ----------------
def subtitulo(x0=352, x1=933, cap_top=229.5, cap_h=29.5):
    f = TTFont('' + __import__('os').path.join(__import__('os').path.dirname(__file__), '..', 'assets', 'fonts', 'Cardo-Regular.woff') + '')
    gs, cmap = f.getGlyphSet(), f.getBestCmap()
    capH = f['OS/2'].sCapHeight or 1400
    k = cap_h / capH
    texto = 'INCORPORAÇÕES'
    nomes = [cmap[ord(c)] for c in texto]
    hmtx = f['hmtx']
    # bounding boxes de cada glifo para ajustar o espaçamento pelo desenho
    from fontTools.pens.boundsPen import BoundsPen
    caixas = []
    for n in nomes:
        bp = BoundsPen(gs); gs[n].draw(bp); caixas.append(bp.bounds)
    larg_tinta = sum((b[2] - b[0]) * k for b in caixas)
    gap = ((x1 - x0) - larg_tinta) / (len(texto) - 1)
    x, partes = x0, []
    base = cap_top + cap_h
    for n, b in zip(nomes, caixas):
        pen = SVGPathPen(gs)
        tp = TransformPen(pen, (k, 0, 0, -k, x - b[0] * k, base))
        gs[n].draw(tp)
        import re as _re
        partes.append(_re.sub(r'-?\d+\.\d+', lambda m: f'{float(m.group()):.1f}'.rstrip('0').rstrip('.'), pen.getCommands()))
        x += (b[2] - b[0]) * k + gap
    return partes

def letra_paths(ps):
    # cada parte é um path próprio; só o bojo (anel) usa evenodd
    return [f'<path d="{d}"' + (' fill-rule="evenodd"' if d.count('M') > 1 else '') + '/>' for d in ps]

def logo_horizontal(ids=False):
    i = (lambda n: f' id="{n}"') if ids else (lambda n: '')
    # ícone reduzido para caber na altura do arco do print (x 140..319, y 52..247)
    s = 195.5 / (284.65 - 25.0)
    tx, ty = 140 - 100.65 * s, 52 - 25.0 * s
    ic = f'<g{i("icone")} transform="translate({tx:.3f} {ty:.3f}) scale({s:.5f})">{icone_svg(MARFIM, OURO, ids)}</g>'
    let = ''.join(f'<g{i("l-" + c)}>' + ''.join(letra_paths(ps)) + '</g>' for c, ps in LETRAS.items())
    nome = f'<g{i("nome")} fill="{MARFIM}">{let}</g><g{i("reg")} stroke="{MARFIM}">{REG}</g>'
    sub = ''.join(f'<path d="{d}"/>' for d in subtitulo())
    return ic + nome + f'<g{i("sub")} fill="{OURO}">{sub}</g>'

if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else '.'
    vb = '128 40 822 232'
    open(f'{out}/impera-logo.svg', 'w').write(
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}" role="img" aria-label="Impera Incorporações">{logo_horizontal()}</svg>')
    x, y, w, h = ICONE_VB
    open(f'{out}/impera-icone.svg', 'w').write(
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{x} {y} {w} {h}" role="img" aria-label="Impera">{icone_svg()}</svg>')
    # partes para a abertura animada
    json.dump({'arcoExt': ARCO_EXT, 'arcoInt': ARCO_INT, 'colE': COL_E, 'colC': COL_C, 'colD': COL_D, 'icone': icone_svg(MARFIM, OURO, True), 'iconeVB': ICONE_VB,
               'letras': {c: ''.join(letra_paths(ps)) for c, ps in LETRAS.items()}, 'reg': REG,
               'sub': subtitulo(), 'logoVB': vb, 'logo': logo_horizontal(True)},
              open(f'{out}/logo-partes.json', 'w'))
    print('ok')
