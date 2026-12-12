import os
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.pdfmetrics import registerFontFamily
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import (
    BaseDocTemplate,
    Frame,
    PageTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
)

# Palette
SLATE_900 = colors.HexColor("#0F172A")
SLATE_800 = colors.HexColor("#1E293B")
SLATE_700 = colors.HexColor("#334155")
SLATE_600 = colors.HexColor("#475569")
SLATE_300 = colors.HexColor("#CBD5E1")
INDIGO_800 = colors.HexColor("#3730A3")

# Balanced A4 layout geometry (in points)
MARGIN_X = 42
MARGIN_TOP = 36
MARGIN_BOTTOM = 36
CONTENT_WIDTH = A4[0] - (MARGIN_X * 2)

# Consistent vertical rhythm (inter_section > inter_entry > intra_item)
SPACE_SECTION_BEFORE = 11.0
SPACE_RULE_AFTER = 4.2
SPACE_ENTRY_AFTER = 5.5
SPACE_SUB_AFTER = 1.8


def register_fonts() -> str:
    """Register embedded Calibri TrueType family with safe fallback to Helvetica."""
    font_dir = r"C:\Windows\Fonts"
    font_files = {
        "Calibri": os.path.join(font_dir, "calibri.ttf"),
        "Calibri-Bold": os.path.join(font_dir, "calibrib.ttf"),
        "Calibri-Italic": os.path.join(font_dir, "calibrii.ttf"),
        "Calibri-BoldItalic": os.path.join(font_dir, "calibriz.ttf"),
    }

    if all(os.path.exists(path) for path in font_files.values()):
        for name, path in font_files.items():
            pdfmetrics.registerFont(TTFont(name, path))
        registerFontFamily(
            "Calibri",
            normal="Calibri",
            bold="Calibri-Bold",
            italic="Calibri-Italic",
            boldItalic="Calibri-BoldItalic",
        )
        return "Calibri"

    return "Helvetica"


def build_styles(font_family: str) -> dict:
    """Create consistent typographic hierarchy for the resume."""
    base = getSampleStyleSheet()["Normal"]
    bold_font = f"{font_family}-Bold"
    italic_font = (
        f"{font_family}-Italic" if font_family == "Calibri" else "Helvetica-Oblique"
    )

    return {
        "name": ParagraphStyle(
            "NameStyle",
            parent=base,
            fontName=bold_font,
            fontSize=19.5,
            leading=22.0,
            alignment=1,
            textColor=SLATE_900,
        ),
        "role": ParagraphStyle(
            "RoleStyle",
            parent=base,
            fontName=bold_font,
            fontSize=11.0,
            leading=14.0,
            alignment=1,
            textColor=INDIGO_800,
        ),
        "contact": ParagraphStyle(
            "ContactStyle",
            parent=base,
            fontName=font_family,
            fontSize=9.0,
            leading=12.0,
            alignment=1,
            textColor=SLATE_700,
        ),
        "section_heading": ParagraphStyle(
            "SectionHeading",
            parent=base,
            fontName=bold_font,
            fontSize=10.2,
            leading=12.2,
            textColor=SLATE_900,
        ),
        "body": ParagraphStyle(
            "BodyStyle",
            parent=base,
            fontName=font_family,
            fontSize=9.1,
            leading=12.2,
            alignment=0,
            textColor=SLATE_800,
        ),
        "entry_title": ParagraphStyle(
            "EntryTitle",
            parent=base,
            fontName=bold_font,
            fontSize=9.5,
            leading=12.0,
            textColor=SLATE_900,
        ),
        "entry_date": ParagraphStyle(
            "EntryDate",
            parent=base,
            fontName=italic_font,
            fontSize=8.9,
            leading=12.0,
            alignment=2,
            textColor=SLATE_600,
        ),
        "entry_subtitle": ParagraphStyle(
            "EntrySubtitle",
            parent=base,
            fontName=italic_font,
            fontSize=8.8,
            leading=11.4,
            textColor=SLATE_600,
        ),
        "entry_meta": ParagraphStyle(
            "EntryMeta",
            parent=base,
            fontName=font_family,
            fontSize=8.7,
            leading=11.4,
            textColor=SLATE_700,
        ),
        "bullet": ParagraphStyle(
            "BulletStyle",
            parent=base,
            fontName=font_family,
            fontSize=8.9,
            leading=11.6,
            leftIndent=11,
            firstLineIndent=-8,
            textColor=SLATE_800,
        ),
        "skill": ParagraphStyle(
            "SkillStyle",
            parent=base,
            fontName=font_family,
            fontSize=9.0,
            leading=11.8,
            textColor=SLATE_800,
        ),
    }


def append_section_heading(story: list, title: str, styles: dict, first: bool = False) -> None:
    """Append a uniform section title with full-width bottom divider."""
    if not first:
        story.append(Spacer(1, SPACE_SECTION_BEFORE))

    heading_table = Table([[Paragraph(title, styles["section_heading"])]], colWidths=[CONTENT_WIDTH])
    heading_table.setStyle(
        TableStyle(
            [
                ("LINEBELOW", (0, 0), (-1, -1), 0.75, SLATE_300),
                ("TOPPADDING", (0, 0), (-1, -1), 0),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 2.0),
                ("LEFTPADDING", (0, 0), (-1, -1), 0),
                ("RIGHTPADDING", (0, 0), (-1, -1), 0),
            ]
        )
    )
    story.append(heading_table)
    story.append(Spacer(1, SPACE_RULE_AFTER))


def append_entry_header(
    story: list,
    title_html: str,
    date_text: str,
    styles: dict,
    subtitle_html: str | None = None,
    meta_html: str | None = None,
    after_space: float = SPACE_SUB_AFTER,
) -> None:
    """Append a standardized 2-column entry header with optional context and metadata lines."""
    date_col_width = 110
    title_col_width = CONTENT_WIDTH - date_col_width

    header_table = Table(
        [
            [
                Paragraph(title_html, styles["entry_title"]),
                Paragraph(date_text, styles["entry_date"]),
            ]
        ],
        colWidths=[title_col_width, date_col_width],
    )
    header_table.setStyle(
        TableStyle(
            [
                ("VALIGN", (0, 0), (-1, -1), "BOTTOM"),
                ("TOPPADDING", (0, 0), (-1, -1), 0),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 0.5),
                ("LEFTPADDING", (0, 0), (-1, -1), 0),
                ("RIGHTPADDING", (0, 0), (-1, -1), 0),
            ]
        )
    )
    story.append(header_table)

    if subtitle_html:
        story.append(Spacer(1, 0.8))
        story.append(Paragraph(subtitle_html, styles["entry_subtitle"]))

    if meta_html:
        story.append(Spacer(1, 0.8))
        story.append(Paragraph(meta_html, styles["entry_meta"]))

    if after_space > 0:
        story.append(Spacer(1, after_space))


def append_bullets(story: list, bullets: list[str], styles: dict, after_space: float = SPACE_ENTRY_AFTER) -> None:
    """Append bulleted points with consistent hanging indent and trailing gap."""
    for idx, bullet in enumerate(bullets):
        story.append(Paragraph(f"&bull; {bullet}", styles["bullet"]))
        if idx < len(bullets) - 1:
            story.append(Spacer(1, 1.0))
    if after_space > 0:
        story.append(Spacer(1, after_space))


def generate_pdf() -> None:
    """Generate structurally balanced, ATS-friendly single-page resume at public/images/Profile.pdf."""
    pdf_path = r"c:\Users\An\Herd\portofolio\public\images\Profile.pdf"
    os.makedirs(os.path.dirname(pdf_path), exist_ok=True)

    font_family = register_fonts()
    styles = build_styles(font_family)

    frame_height = A4[1] - MARGIN_TOP - MARGIN_BOTTOM
    frame = Frame(
        MARGIN_X,
        MARGIN_BOTTOM,
        CONTENT_WIDTH,
        frame_height,
        leftPadding=0,
        rightPadding=0,
        topPadding=0,
        bottomPadding=0,
        id="main_frame",
    )

    doc = BaseDocTemplate(
        pdf_path,
        pagesize=A4,
        pageTemplates=[PageTemplate(id="A4Resume", frames=[frame])],
        title="Ridhwan Anang Ma'ruf - Full Stack Developer Resume",
        author="Ridhwan Anang Ma'ruf",
        subject="Full Stack Software Engineer Curriculum Vitae (ATS Optimized)",
        keywords=(
            "Full Stack Developer, Software Engineer, Laravel, PHP, React.js, TypeScript, "
            "JavaScript, Node.js, Python, FastAPI, PostgreSQL, MongoDB, MySQL, Redis, "
            "RabbitMQ, AWS S3, Cloudflare R2, RESTful API, Clean Architecture"
        ),
        creator="Ridhwan Anang Ma'ruf",
    )

    story: list = []

    # ==================== 1. HEADLINE & 2. CONTACT ====================
    story.append(Paragraph("RIDHWAN ANANG MA'RUF", styles["name"]))
    story.append(Spacer(1, 1.5))
    story.append(Paragraph("Full Stack Developer", styles["role"]))
    story.append(Spacer(1, 3.0))

    contact_line_1 = (
        "Tangerang Selatan, Indonesia &bull; "
        "<a href='tel:+6281298502177'>+62 812-9850-2177</a> &bull; "
        "<a href='mailto:ridhwananang@gmail.com'>ridhwananang@gmail.com</a>"
    )
    contact_line_2 = (
        "<a href='https://ridhwananang.id'>ridhwananang.id</a> &bull; "
        "<a href='https://github.com/ridhwananang'>github.com/ridhwananang</a> &bull; "
        "<a href='https://www.linkedin.com/in/ridhwan-anang-ma-ruf/'>linkedin.com/in/ridhwan-anang-ma-ruf</a>"
    )
    story.append(Paragraph(contact_line_1, styles["contact"]))
    story.append(Paragraph(contact_line_2, styles["contact"]))
    story.append(Spacer(1, 6.0))

    # ==================== 3. PROFESSIONAL SUMMARY ====================
    append_section_heading(story, "PROFESSIONAL SUMMARY", styles, first=True)
    summary_text = (
        "Results-driven Full Stack Developer with end-to-end experience engineering scalable, production-ready web applications "
        "from concept to deployment. Proficient in designing robust backend architectures using Laravel, Node.js, and Python (FastAPI), "
        "alongside responsive single-page interfaces with React.js and TypeScript, backed by relational and NoSQL databases "
        "(PostgreSQL, MySQL, MongoDB). Adept at applying Clean Architecture principles, asynchronous queue pipelines, cloud object "
        "storage (AWS S3, Cloudflare R2), and WebAuthn biometric authentication to deliver high-reliability software systems."
    )
    story.append(Paragraph(summary_text, styles["body"]))

    # ==================== 4. EXPERIENCE (WORK & KEY PROJECTS) ====================
    append_section_heading(story, "EXPERIENCE", styles)

    experiences = [
        {
            "role": "Full Stack Developer",
            "period": "Aug 2026 &ndash; Dec 2026",
            "context": "Notaris Suite &ndash; Notary Office Information System (Kantor Notaris Nurul Huda Nelson, S.H., M.Kn.)",
            "bullets": [
                "Engineered a centralized notary office information system using Laravel, React.js, TypeScript, PostgreSQL/MySQL, and Tailwind CSS to unify client biodata and document management.",
                "Built a deed stage tracking module (Monitoring Tahapan Akta) providing stage-by-stage visibility into client deed progress across active workflows.",
                "Implemented notary authorization workflows (Otorisasi Notaris) for formal validation of client documents, deed drafts, minuta records, and payment installment terms.",
                "Developed structured client folder archiving, handover minutes (BAST) generation, automated report printing, user authentication, and light/dark mode UI support.",
            ],
        },
        {
            "role": "Full Stack Developer",
            "period": "Apr 2026 &ndash; Jun 2026",
            "context": "SiPresens &ndash; Integrated School Attendance &amp; Academic System",
            "bullets": [
                "Engineered an end-to-end academic attendance ecosystem serving 100+ active daily users across 4 role-based portals (Admin, Teachers, Parents, and Students) with 100% access control compliance.",
                "Built an asynchronous WhatsApp notification pipeline via Laravel Queue Jobs, dispatching real-time attendance alerts and absence reports directly to parents within seconds.",
                "Integrated Cloudflare R2 object storage for medical leave documentation and deployed passwordless biometric authentication using WebAuthn Passkeys.",
                "Automated a multi-format reporting engine delivering streaming CSV/Excel exports and print-ready PDF summaries, reducing administrative processing time by 50%.",
            ],
        },
        {
            "role": "Full Stack Developer &amp; System Architect",
            "period": "Jan 2026 &ndash; Jun 2026",
            "context": "NutriVision &ndash; AI Dietary &amp; Nutrition Platform &bull; DBS Foundation Coding Camp Capstone (4-Member Team, Cohort ID: CC26-PSU071)",
            "bullets": [
                "Developed a full-stack AI dietary intelligence platform in a 4-person agile team, synchronizing client interfaces, relational database schemas, and external AI inference services.",
                "Implemented Clean Architecture using the Repository Pattern with dynamic driver binding to decouple core business logic from Supabase PostgreSQL data persistence.",
                "Streamlined a multi-modal AI integration pipeline combining Python FastAPI Computer Vision microservices for meal detection with Groq LLaMA 3.3 LLMs, achieving sub-500ms API response times.",
                "Crafted 8+ responsive React.js and TypeScript dashboard interfaces featuring real-time camera streaming via browser MediaDevices, dynamic macro tracking, and an interactive AI chatbot, improving mobile usability scores by 40%.",
            ],
        },
    ]

    for idx, exp in enumerate(experiences):
        append_entry_header(
            story,
            exp["role"],
            exp["period"],
            styles,
            subtitle_html=exp["context"],
        )
        trailing = SPACE_ENTRY_AFTER if idx < len(experiences) - 1 else 0
        append_bullets(story, exp["bullets"], styles, after_space=trailing)

    # ==================== 5. EDUCATION & CERTIFICATIONS ====================
    append_section_heading(story, "EDUCATION &amp; CERTIFICATIONS", styles)

    append_entry_header(
        story,
        "Universitas Pamulang &ndash; B.S. in Informatics Engineering (Software Engineering Focus)",
        "Mar 2024 &ndash; Present",
        styles,
        meta_html="Expected Graduation: 2028 &bull; Tangerang Selatan, Indonesia &bull; <b>Coursework:</b> Software Engineering, Data Structures, Relational Databases",
    )
    story.append(Spacer(1, SPACE_ENTRY_AFTER - SPACE_SUB_AFTER))

    append_entry_header(
        story,
        "Asah led by Dicoding Supported by GoTo &ndash; AI Full-Stack Developer",
        "Aug 2026 &ndash; Present",
        styles,
        meta_html="Dicoding Indonesia &amp; GoTo &bull; Intensive AI &amp; Full-Stack Engineering Program",
    )
    story.append(Spacer(1, SPACE_ENTRY_AFTER - SPACE_SUB_AFTER))

    append_entry_header(
        story,
        "Coding Camp 2026 Powered by DBS Foundation &ndash; Full-Stack Web Developer",
        "Issued Jul 2026",
        styles,
        meta_html="Dicoding Indonesia &amp; DBS Foundation &bull; Credential ID: CC26/GRAD/XXVI-07/CFCC288D6Y1198 (943 Learning Hours)",
        after_space=0,
    )

    # ==================== 6. SKILLS ====================
    append_section_heading(story, "SKILLS", styles)

    skills_data = [
        ("Programming Languages", "JavaScript (ES6+), TypeScript, PHP, Python, SQL, HTML5, CSS3"),
        ("Frameworks &amp; Libraries", "Laravel, React.js, Node.js (Hapi/Express), FastAPI, Inertia.js, Tailwind CSS, Bootstrap"),
        ("Databases &amp; Cloud Storage", "PostgreSQL (Supabase), MySQL, MongoDB, Redis, SQLite, AWS (S3, EC2, RDS, IAM), Cloudflare R2"),
        ("Architecture &amp; Tools", "Clean Architecture, RESTful API Design, Git, GitHub, RabbitMQ, Queue Jobs, WebAuthn Passkeys, Postman"),
    ]
    for idx, (label, items) in enumerate(skills_data):
        story.append(Paragraph(f"<b>{label}:</b> {items}", styles["skill"]))
        if idx < len(skills_data) - 1:
            story.append(Spacer(1, 2.6))

    doc.build(story)
    print(f"Successfully generated ATS-optimized PDF using {font_family} at: {pdf_path}")


if __name__ == "__main__":
    generate_pdf()
