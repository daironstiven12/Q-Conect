#!/usr/bin/env python3
"""Regenerate docs/documentacion/Documentacion_Q-Conecta.docx (+ PDF optional).

No network. No dependency installation. Requires python-docx and Pillow.
Run from repository root:
    python3 docs/documentacion/generate_documentation.py [--pdf]

To rebuild after Fases H or I:
1. update/add chapters under docs/documentacion/;
2. re-run python3 docs/documentacion/generate_documentation.py [--pdf];
3. verify pages, TOC, header/footer, then request LibreOffice render checks.

ICONTEC formatting choices marked MARGINS etc. are configurable pending UTCH regulation.
"""
from __future__ import annotations

import argparse
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DOCS = ROOT / "docs" / "documentacion"
OUTPUT = DOCS / "Documentacion_Q-Conecta.docx"
OUTPUT_PDF = DOCS / "Documentacion_Q-Conecta.pdf"

# ICONTEC NTC 1486 values not asserted. Confirm margins/fonts with UTCH regulation.
# Single place for adjustment after confirmation. Values are document construction only.
MARGINS = {
    "top": 3.0,      # cm
    "bottom": 3.0,   # cm
    "left": 3.0,     # cm
    "right": 2.5,    # cm
}
FONT_NAME = "Arial"  # or "Times New Roman"; ICONTEC permits Arial/Times New Roman.
FONT_SIZE_PT = 12
LINE_SPACING = 1.5
BODY_ALIGNMENT = "JUSTIFY"  # or "LEFT"; both permitted; choose justified.
FIRST_LINE_INDENT_CM = 1.25
PAPER_SIZE = "LETTER"
HEADER_HEIGHT_CM = 1.0
FOOTER_HEIGHT_CM = 1.0
LOGO_WIDTH_INCH = 0.85
COVER_LOGO_WIDTH_INCH = 3.0
DOC_TITLE = "Q-Conecta: documentación técnica del sistema de conectividad turística de Quibdó y el Chocó"
DOC_SHORT_NAME = "Q-Conecta"
DOC_VERSION = "Borrador"
AUTHORS = "Dairon Stiven Orejuela Palacios; [Campo en blanco resaltado: demás integrantes]"

PRELIMINARY_FILES = [
    "Preliminares-00-Ficha.md",
    "Preliminares-02-Hoja-Aprobacion.md",
    "Preliminares-03-Dedicatoria.md",
    "Preliminares-04-Agradecimientos.md",
    "Preliminares-05-Resumen.md",
    "Preliminares-06-Abstract.md",
    # TOC + list tables + list figures inserted by renderer.
    "Preliminares-10-Glosario.md",
]
CHAPTERS = [f"{i:02d}-" for i in range(1, 12)]
AFTER_CHAPTERS = ["Referencias.md", "Anexos.md"]


def inches(value: float):
    from docx.shared import Inches
    return Inches(value)


def cm(value: float):
    from docx.shared import Cm
    return Cm(value)


def pt(value: float):
    from docx.shared import Pt
    return Pt(value)


def clear_container(container) -> None:
    element = container._element
    for child in list(element):
        element.remove(child)


def field_run(run, instruction: str) -> None:
    """Insert an updateable Word field in a run."""
    from docx.oxml import OxmlElement
    begin = OxmlElement("w:fldChar"); begin.set(qn("w:fldCharType"), "begin")
    instr = OxmlElement("w:instrText"); instr.set(qn("xml:space"), "preserve"); instr.text = instruction
    separate = OxmlElement("w:fldChar"); separate.set(qn("w:fldCharType"), "separate")
    text = OxmlElement("w:t"); text.text = ""
    end = OxmlElement("w:fldChar"); end.set(qn("w:fldCharType"), "end")
    run._r.append(begin); run._r.append(instr); run._r.append(separate); run._r.append(text); run._r.append(end)


def qn(name: str) -> str:
    from docx.oxml.ns import qn as _qn
    return _qn(name)


def page_field(paragraph, fmt: str = "decimal") -> None:
    run = paragraph.add_run(); field_run(run, "PAGE")


def generated_list(heading: str, instruction: str) -> None:
    """Insert a page-break + generated list."""
    from docx import Document  # noqa: F401  (keeps dependency checks localized)
    # `doc` passed externally by renderer.
    raise RuntimeError("use add_generated_list(doc,...)")


def add_generated_list(doc, heading: str, instruction: str) -> None:
    doc.add_page_break()
    p = doc.add_paragraph(style="Heading 1"); p.add_run(heading.upper())
    p = doc.add_paragraph(); p.add_run("Actualizar campo en Word/LibreOffice."); p.runs[0].italic = True
    # Remove placeholder; field below renders when updated.
    p._element.getparent().remove(p._element)
    field_para = doc.add_paragraph(); run = field_para.add_run(); field_run(run, instruction)


def set_page_number_format(section, fmt: str, start: int = 1) -> None:
    sect_pr = section._sectPr
    pg_num = sect_pr.find(qn("w:pgNumType"))
    if pg_num is None:
        pg_num = sect_pr.makeelement(qn("w:pgNumType"), {}); sect_pr.append(pg_num)
    pg_num.set(qn("w:fmt"), fmt); pg_num.set(qn("w:start"), str(start))


def disable_first_page(section) -> None:
    section.different_first_page_header_footer = True
    for footer in [section.first_page_footer]:
        footer.is_linked_to_previous = False; clear_container(footer); 
    for header in [section.first_page_header]:
        header.is_linked_to_previous = False; clear_container(header); 


def setup_header_footer(section, logo_png: Path, roman: bool) -> None:
    section.header.is_linked_to_previous = False; section.footer.is_linked_to_previous = False
    clear_container(section.header); clear_container(section.footer); disable_first_page(section)
    section.header_distance = cm(HEADER_HEIGHT_CM); section.footer_distance = cm(FOOTER_HEIGHT_CM)
    table = section.header.add_table(rows=1, cols=2, width=cm(16.0)); table.autofit = False
    table.columns[0].width = cm(3.0); table.columns[1].width = cm(12.0); remove_table_borders(table)
    left = table.cell(0, 0); right = table.cell(0, 1)
    p_left = left.paragraphs[0]; p_right = right.paragraphs[0]
    p_left.add_run().add_picture(str(logo_png), width=inches(LOGO_WIDTH_INCH))
    p_right.alignment = 2  # right
    r = p_right.add_run(DOC_SHORT_NAME); r.font.size = pt(9); r.font.name = FONT_NAME
    fp = section.footer.add_paragraph(); fp.alignment = 1  # center
    page_field(fp, fmt="lowerRoman" if roman else "decimal")
    # Clear `clear_container(section.footer)`, restore PAGE paragraph created above; no placeholder.
    set_page_number_format(section, "lowerRoman" if roman else "decimal", 1)


def remove_table_borders(table) -> None:
    from docx.oxml import OxmlElement
    tbl_pr = table._tbl.tblPr; borders = OxmlElement("w:tblBorders")
    for edge in ["top", "left", "bottom", "right", "insideH", "insideV"]:
        tag = OxmlElement(f"w:{edge}"); tag.set(qn("w:val"), "nil"); borders.append(tag)
    tbl_pr.append(borders)


def set_cell_shading(cell, fill: str) -> None:
    from docx.oxml import OxmlElement
    tc_pr = cell._tc.get_or_add_tcPr(); shd = OxmlElement("w:shd"); shd.set(qn("w:fill"), fill); tc_pr.append(shd)


def set_table_header(row) -> None:
    from docx.oxml import OxmlElement
    tr_pr = row._tr.get_or_add_trPr(); tbl_header = OxmlElement("w:tblHeader"); tr_pr.append(tbl_header)


def render_inline(paragraph, text: str, *, code=False) -> None:
    """Render bold + inline code + blank markers; no external HTML."""
    if code:
        run = paragraph.add_run(text); run.font.name = "Consolas"; run.font.size = pt(10); return
    # preserve `code` spans and **bold** in simple chunks
    pattern = re.compile(r"(\*\*[^*]+\*\*|`[^`]+`)")
    pos = 0
    for match in pattern.finditer(text):
        if match.start() > pos: add_plain_or_blank(paragraph, text[pos:match.start()])
        token = match.group(0)
        if token.startswith("**"):
            run = paragraph.add_run(token[2:-2]); run.bold = True
            if "Campo en blanco resaltado" in token or "[En blanco]" in token: highlight(run)
        else:
            run = paragraph.add_run(token[1:-1]); run.font.name = "Consolas"; run.font.size = pt(10)
        pos = match.end()
    if pos < len(text): add_plain_or_blank(paragraph, text[pos:])


def add_plain_or_blank(paragraph, text: str) -> None:
    if not text: return
    if "[Campo en blanco resaltado" in text or "[En blanco]" in text:
        # split simple placeholders
        parts = re.split(r"(\[Campo en blanco resaltado[^\]]*\]|\[En blanco[^\]]*\])", text)
        for part in parts:
            if not part: continue
            run = paragraph.add_run(part)
            if part.startswith("[Campo en blanco resaltado") or part.startswith("[En blanco"): highlight(run)
    else:
        paragraph.add_run(text)


def highlight(run) -> None:
    from docx.enum.text import WD_COLOR_INDEX
    run.font.highlight_color = WD_COLOR_INDEX.YELLOW
    run.bold = True


def add_para(doc, text: str, style=None, *, indent=True, align=None):
    p = doc.add_paragraph(style=style); render_inline(p, text)
    if style in [None, "Normal"]:
        p.paragraph_format.line_spacing = LINE_SPACING; p.paragraph_format.space_after = pt(6)
        p.alignment = align if align is not None else (1 if BODY_ALIGNMENT == "JUSTIFY" else 0)
        if indent: p.paragraph_format.first_line_indent = cm(FIRST_LINE_INDENT_CM)
    return p


def render_markdown(doc, source: str, *, chapter_number: int | None = None, chapter_file: bool=False) -> None:
    lines = source.splitlines(); i = 0; first_h1 = True
    while i < len(lines):
        line = lines[i].rstrip(); stripped = line.strip()
        if not stripped or stripped.startswith("<!--") or stripped.startswith("<!--"):
            i += 1; continue
        if stripped == "```" or stripped.startswith("```"):
            fence = stripped; lang = fence[3:].strip(); i += 1; code_lines=[]
            while i < len(lines) and lines[i].strip() != "```": code_lines.append(lines[i]); i += 1
            i += 1
            p = doc.add_paragraph(); p.paragraph_format.left_indent = cm(0.5); p.paragraph_format.space_before=pt(4); p.paragraph_format.space_after=pt(4)
            run=p.add_run("\n".join(code_lines)); run.font.name="Consolas"; run.font.size=pt(9); 
            # snippets are not truncated in source; repo uses short snippets.
            continue
        if stripped.startswith("<!--"): i += 1; continue
        if stripped.startswith("# "):
            text=stripped[2:].strip(); text=text.upper()
            if chapter_number is not None and first_h1: text=f"{chapter_number}. {text}"
            p=doc.add_paragraph(style="Heading 1"); p.add_run(text); first_h1=False; i += 1; continue
        if stripped.startswith("## "):
            p=doc.add_paragraph(style="Heading 2"); render_inline(p, stripped[3:].strip()); i += 1; continue
        if stripped.startswith("### "):
            p=doc.add_paragraph(style="Heading 3"); render_inline(p, stripped[4:].strip()); i += 1; continue
        if stripped.startswith("#### "):
            p=doc.add_paragraph(style="Heading 4"); render_inline(p, stripped[5:].strip()); i += 1; continue
        if stripped.startswith("|") and i + 1 < len(lines) and set(lines[i+1].replace("|","").replace(":","").replace("-","").replace(" ","")) == set():
            table_lines=[stripped]; i += 2
            while i < len(lines) and lines[i].strip().startswith("|"): table_lines.append(lines[i].strip()); i += 1
            render_table(doc, table_lines); continue
        if stripped.startswith("|"):
            table_lines=[stripped]; i += 1
            # Some generated tables may omit separator; render simple.
            while i < len(lines) and lines[i].strip().startswith("|"): table_lines.append(lines[i].strip()); i += 1
            render_table(doc, table_lines, check_separator=False); continue
        if stripped.startswith("- ") or stripped.startswith("* "):
            p=doc.add_paragraph(style="List Bullet"); render_inline(p, stripped[2:]); i += 1; continue
        if re.match(r"^\d+\.\s+", stripped):
            p=doc.add_paragraph(style="List Number"); render_inline(p, re.sub(r"^\d+\.\s+","",stripped)); i += 1; continue
        add_para(doc, stripped); i += 1


def split_table_row(row: str) -> list[str]:
    return [c.strip() for c in row.strip().strip("|").split("|")]


def render_table(doc, table_lines: list[str], check_separator=True) -> None:
    if len(table_lines) < 2: return
    rows=[split_table_row(x) for x in table_lines]
    if check_separator or (len(rows)>1 and all(set(c)<=set("-: ") for c in rows[1])):
        rows=rows[:1]+rows[2:]
    width=max(len(r) for r in rows); rows=[r+[""]*(width-len(r)) for r in rows]
    table=doc.add_table(rows=1,cols=width); table.style="Table Grid"; table.autofit=True
    hdr=table.rows[0].cells
    for j,text in enumerate(rows[0]): render_inline(hdr[j].paragraphs[0], text); hdr[j].paragraphs[0].runs[0].bold=True if hdr[j].paragraphs[0].runs else None; set_cell_shading(hdr[j],"E9E4D8")
    set_table_header(table.rows[0])
    for r in rows[1:]:
        cells=table.add_row().cells
        for j,text in enumerate(r): render_inline(cells[j].paragraphs[0], text)
    doc.add_paragraph()


def insert_generated_preliminaries(doc) -> None:
    add_generated_list(doc,"TABLA DE CONTENIDO",'TOC \\o "1-3" \\h \\z \\u')
    add_generated_list(doc,"LISTA DE TABLAS",'TOC \\c "Tabla"')
    add_generated_list(doc,"LISTA DE FIGURAS",'TOC \\c "Figura"')


def cover(doc, logo_emblema: Path) -> None:
    p=doc.add_paragraph(); p.alignment=1; p.paragraph_format.space_before=pt(50); p.add_run().add_picture(str(logo_emblema),width=inches(COVER_LOGO_WIDTH_INCH))
    p=doc.add_paragraph(); p.alignment=1; r=p.add_run("Documentación técnica"); r.font.size=pt(20); r.bold=True
    p=doc.add_paragraph(); p.alignment=1; r=p.add_run("Sistema de conectividad turística de Quibdó y el Chocó"); r.font.size=pt(14)
    p=doc.add_paragraph(); p.alignment=1; r=p.add_run("Documentación técnica completa"); r.font.size=pt(12); r.italic=True
    for text in ["Universidad Tecnológica del Chocó (UTCH)","Ingeniería de Sistemas · Teoría de Grafos · Semestre octavo","Autores","Dairon Stiven Orejuela Palacios","[Campo en blanco resaltado: demás integrantes]","Docente · [Campo en blanco resaltado: nombre]","[Campo en blanco resaltado: mes y año] · Quibdó, Chocó, Colombia"]:
        p=doc.add_paragraph(); p.alignment=1; render_inline(p,text); p.paragraph_format.space_after=pt(5)


def setup_document(doc) -> None:
    from docx.enum.section import WD_SECTION_START
    # cover section
    sec0=doc.sections[0]; sec0.page_width=inches(8.5); sec0.page_height=inches(11); sec0.start_type=WD_SECTION_START.NEW_PAGE
    sec0.top_margin=cm(MARGINS["top"]);sec0.bottom_margin=cm(MARGINS["bottom"]);sec0.left_margin=cm(MARGINS["left"]);sec0.right_margin=cm(MARGINS["right"])
    sec0.header.is_linked_to_previous=False;sec0.footer.is_linked_to_previous=False;clear_container(sec0.header);clear_container(sec0.footer);disable_first_page(sec0)
    styles=doc.styles
    normal=styles["Normal"]; normal.font.name=FONT_NAME;normal.font.size=pt(FONT_SIZE_PT);normal.paragraph_format.line_spacing=LINE_SPACING;normal.paragraph_format.space_after=pt(6);normal.paragraph_format.alignment=1
    for name in ["Heading 1","Heading 2","Heading 3","Heading 4"]:
        st=styles[name];st.font.name=FONT_NAME;st.font.color.rgb=None;st.paragraph_format.space_before=pt(12);st.paragraph_format.space_after=pt(6);st.paragraph_format.keep_with_next=True
    h1=styles["Heading 1"];h1.font.size=pt(14);h1.font.bold=True;h1.paragraph_format.page_break_before=True;h1.font.all_caps=True
    h2=styles["Heading 2"];h2.font.size=pt(12);h2.font.bold=True
    h3=styles["Heading 3"];h3.font.size=pt(12);h3.font.bold=True


def add_section(doc, roman: bool, logo_png: Path):
    from docx.enum.section import WD_SECTION_START
    section=doc.add_section(WD_SECTION_START.NEW_PAGE); section.page_width=inches(8.5);section.page_height=inches(11);section.top_margin=cm(MARGINS["top"]);section.bottom_margin=cm(MARGINS["bottom"]);section.left_margin=cm(MARGINS["left"]);section.right_margin=cm(MARGINS["right"]);setup_header_footer(section,logo_png,roman);return section


def build() -> Path:
    try:
        from docx import Document
        from docx.shared import Pt
        from PIL import Image
    except ImportError as exc:
        raise SystemExit(f"Falta dependencia local ({exc}). No se instala. Requiere python-docx + Pillow.") from exc

    DOCS.mkdir(parents=True,exist_ok=True)
    tmpdir=Path(tempfile.mkdtemp(prefix="q-conecta-doc-",dir="/tmp/opencode" if Path("/tmp/opencode").exists() else None)); 
    try:
        logo_source=ROOT/"public"/"logo-nombre.webp"; logo_png=tmpdir/"logo-nombre.png"; Image.open(logo_source).convert("RGBA").save(logo_png); logo_emblema=ROOT/"public"/"logo-emblema.png"
        doc=Document();setup_document(doc);cover(doc,logo_emblema)
        prelim=add_section(doc,roman=True,logo_png=logo_png); _=prelim
        for filename in PRELIMINARY_FILES:
            path=DOCS/filename
            if not path.exists(): continue
            # `Ficha`/`Hoja` etc retain source; skip source TOC placeholders inserted generated.
            render_markdown(doc,path.read_text(encoding="utf-8"))
            if filename=="Preliminares-06-Abstract.md": insert_generated_preliminaries(doc)
        # `Ficha` renders first in prelim; source portada skipped; hoja etc.
        # Insert generated lists after Abstract if not inserted.
        body=add_section(doc,roman=False,logo_png=logo_png);_=body
        chapter_number=1
        for prefix in CHAPTERS:
            matches=sorted(DOCS.glob(prefix+"*.md"))
            if not matches: continue
            render_markdown(doc,matches[0].read_text(encoding="utf-8"),chapter_number=chapter_number);chapter_number += 1
        for filename in AFTER_CHAPTERS:
            path=DOCS/filename
            if path.exists(): render_markdown(doc,path.read_text(encoding="utf-8"))
        doc.core_properties.title=DOC_TITLE;doc.core_properties.author=AUTHORS;doc.core_properties.subject="Documentación académica Q-Conecta";doc.core_properties.comments="Borrador; ICONTEC NTC 1486 + NTC 5613; márgenes pendientes de confirmar con reglamento UTCH."
        # Word/LibreOffice: actualizar campos TOC/listas al abrir.
        from docx.oxml import OxmlElement
        settings=doc.settings.element
        if settings.find(qn("w:updateFields")) is None:
            update_fields=OxmlElement("w:updateFields");update_fields.set(qn("w:val"),"true");settings.append(update_fields)
        doc.save(OUTPUT);return OUTPUT
    finally:
        shutil.rmtree(tmpdir,ignore_errors=True)


def update_with_libreoffice(docx_path: Path, want_pdf: bool) -> list[str]:
    """Convert/render with LibreOffice; fields remain updateable in Word/LibreOffice."""
    office=shutil.which("libreoffice") or shutil.which("soffice")
    if not office: return ["LibreOffice no disponible; TOC/list fields insertados pero no actualizados."]
    notes=[];tempdir=Path(tempfile.mkdtemp(prefix="qc-lo-",dir="/tmp/opencode" if Path("/tmp/opencode").exists() else None))
    try:
        if want_pdf:
            out_pdf=tempdir/"pdf";out_pdf.mkdir();subprocess.run([office,"--headless","--convert-to","pdf","--outdir",str(out_pdf),str(docx_path)],check=True,timeout=120,stdout=subprocess.PIPE,stderr=subprocess.PIPE);pdf=out_pdf/docx_path.with_suffix(".pdf").name
            if pdf.exists(): shutil.copyfile(pdf,OUTPUT_PDF);notes.append(f"PDF generado {OUTPUT_PDF}.")
    except (subprocess.CalledProcessError,subprocess.TimeoutExpired) as exc: notes.append(f"LibreOffice no pudo PDF: {exc}.")
    finally: shutil.rmtree(tempdir,ignore_errors=True)
    return notes

def verify(docx_path: Path) -> list[str]:
    """Structural verification (not visual)."""
    try: from docx import Document
    except ImportError: return ["No se pudo reabrir: python-docx no disponible."]
    doc=Document(docx_path); notes=[f"Reabierto; páginas físicas no disponibles hasta render.",f"Secciones={len(doc.sections)}; párrafos={len(doc.paragraphs)}; tablas={len(doc.tables)}."]
    headings=[p.text for p in doc.paragraphs if p.style.name.startswith("Heading 1")]; notes.append(f"Heading1={len(headings)}.")
    joined="\n".join(p.text for p in doc.paragraphs);notes.append("TOC" if "TABLA DE CONTENIDO" in joined else "Falta TOC");notes.append("LISTA DE TABLAS" if "LISTA DE TABLAS" in joined else "Falta lista tablas");notes.append("LISTA DE FIGURAS" if "LISTA DE FIGURAS" in joined else "Falta lista figuras")
    for sec in doc.sections[1:]:
        header_text=" ".join(c.text for t in sec.header.tables for r in t.rows for c in r.cells); notes.append("header logo+name" if sec.header.paragraphs or sec.header.tables else "header vacío");_=header_text;notes.append("footer" if sec.footer.paragraphs else "footer vacío")
    pdf_info=""
    if shutil.which("pdfinfo") and OUTPUT_PDF.exists():
        proc=subprocess.run(["pdfinfo",str(OUTPUT_PDF)],check=False,text=True,stdout=subprocess.PIPE,stderr=subprocess.PIPE);pdf_info=proc.stdout
        m=re.search(r"^Pages:\s+(\d+)",pdf_info,re.M); notes.append(f"PDF pages={m.group(1) if m else '?'}")
    return notes


def main() -> int:
    parser=argparse.ArgumentParser();parser.add_argument("--pdf",action="store_true");args=parser.parse_args();path=build();print(f"DOCX {path}")
    for note in update_with_libreoffice(path,args.pdf): print(note)
    for note in verify(path): print("VERIFY",note)
    print("MARGINS",MARGINS,"FONT",FONT_NAME,FONT_SIZE_PT,"LINE",LINE_SPACING,"PAPER",PAPER_SIZE)
    print("Confirmar márgenes NTC1486 vigente + reglamento UTCH; no verificación visual de imágenes.")
    print("Repetir tras Fase H / Fase I: python3 docs/documentacion/generate_documentation.py [--pdf].")
    return 0

if __name__=="__main__": raise SystemExit(main())
