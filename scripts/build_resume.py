from pathlib import Path
from xml.sax.saxutils import escape
import json

from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, KeepTogether
from pypdf import PdfReader

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'public' / 'assets'
OUT.mkdir(parents=True, exist_ok=True)
data = json.loads((ROOT / 'content/portfolio.json').read_text(encoding='utf-8'))
profile = data['profile']
pdfmetrics.registerFont(TTFont('Arial', r'C:\Windows\Fonts\arial.ttf'))
pdfmetrics.registerFont(TTFont('Arial-Bold', r'C:\Windows\Fonts\arialbd.ttf'))
pdfmetrics.registerFontFamily('Arial', normal='Arial', bold='Arial-Bold')
ink = colors.HexColor('#151A22')
styles = {
    'name': ParagraphStyle('name', fontName='Arial-Bold', fontSize=21, leading=24, textColor=ink, spaceAfter=3),
    'role': ParagraphStyle('role', fontName='Arial-Bold', fontSize=11, leading=14, textColor=ink, spaceAfter=4),
    'contact': ParagraphStyle('contact', fontName='Arial', fontSize=9.6, leading=12.3, textColor=ink),
    'section': ParagraphStyle('section', fontName='Arial-Bold', fontSize=10.6, leading=13, spaceBefore=10, spaceAfter=4, textColor=ink),
    'body': ParagraphStyle('body', fontName='Arial', fontSize=10.3, leading=13.2, textColor=ink, spaceAfter=2.5),
    'title': ParagraphStyle('title', fontName='Arial-Bold', fontSize=10.4, leading=13.3, textColor=ink, spaceAfter=2),
    'bullet': ParagraphStyle('bullet', fontName='Arial', fontSize=10.3, leading=13.2, textColor=ink, leftIndent=10, firstLineIndent=-8, spaceAfter=2.5),
}
story = []
def p(text, style='body'):
    return Paragraph(text, styles[style])
def add(text, style='body'):
    story.append(p(text, style))
def section(title):
    add(title, 'section')
def bullets(*items):
    return [p('- ' + text, 'bullet') for text in items]
def project(title, *items):
    story.append(KeepTogether([p(title, 'title')] + bullets(*items)))
    story.append(Spacer(1, 4))

add('BHARATH GURRAM', 'name')
add('Cloud Engineering Internship Candidate | AWS | Python | Docker', 'role')
add(escape(profile['location']) + ' | <link href="mailto:bharathgurram0757@gmail.com" color="#151A22">bharathgurram0757@gmail.com</link> | +91 7013905441', 'contact')
add('<link href="https://www.linkedin.com/in/gurram-bharath-605935395" color="#151A22">linkedin.com/in/gurram-bharath-605935395</link> | <link href="https://github.com/bharath0757" color="#151A22">github.com/bharath0757</link>', 'contact')

section('SUMMARY')
add('Computer Science undergraduate seeking a cloud engineering internship. Foundation in Amazon Web Services (AWS), Python, and cloud deployment models, with experience deploying applications on Vercel and containerizing with Docker. Completed cloud internship training and AWS Skill Builder Cloud Practitioner learning-path training.')

section('EDUCATION')
add('B.Tech, Computer Science and Engineering | GMRIT, Rajam', 'title')
add('2025 - 2029 (Expected) | Scholarship Recipient')

section('TECHNICAL SKILLS')
add('<b>Cloud:</b> AWS fundamentals - EC2, S3, IAM, Lambda; IaaS, PaaS, SaaS; Google Cloud Run (working knowledge); Vercel')
add('<b>Tools:</b> Docker, Git, GitHub | <b>Programming:</b> Python, JavaScript, TypeScript')
add('<b>Backend and Databases:</b> FastAPI, Express, PostgreSQL, Neo4j, MongoDB')
add('<b>Frontend and AI:</b> React, Next.js, HTML, CSS, LangChain, Claude API, Gemini API')

section('PROJECTS')
project('TrialBridge | Clinical Research &amp; AI Platform | HackSprint 2026',
    'Collaborated on FastAPI endpoints, MongoDB schemas, Gemini-assisted eligibility analysis, and React/TypeScript interfaces for trial protocols, participant screening, and e-consent workflows.',
    'Integrated Three.js anatomical views; configured Firebase frontend and Render backend delivery. Research prototype with illustrative simulations, not a clinically validated system.',
    '<link href="https://github.com/bharath0757/TrialBridge">Source: github.com/bharath0757/TrialBridge</link> | <link href="https://trialbridge-in-5443.web.app/">Live demo</link>')
project('CrimeLens AI | Collaborative Case-Analysis Prototype',
    'Contributed entity extraction, fuzzy matching, and entity resolution; React/FastAPI services connect PostgreSQL and Neo4j, with Docker Compose defining service boundaries.')
project('PulseAI | Smart Stadium Intelligence Platform',
    'Developed an Express/React prototype with TypeScript, Gemini API and Socket.IO for real-time stadium operations; deployed an application build on Vercel.')
project('CityPulse | AI-Triaged Civic Issue Platform',
    'Built an HTML/JavaScript prototype using Claude API calls for issue triage and routing, with a SHA-256 hash-chained audit ledger; deployed on Vercel.')

section('EXPERIENCE')
internship = next(item for item in data['journey'] if item['kind'] != 'Education')
add(escape(internship['title']+' | '+internship['organization']+' | '+internship['period']), 'title')
story.extend(bullets(
    'Completed structured training covering Infrastructure as a Service (IaaS), Platform as a Service (PaaS), and Software as a Service (SaaS).',
    'Gained hands-on exposure to AWS tools and cloud infrastructure principles through guided project modules.'))

section('RELEVANT TRAINING')
add('AWS Skill Builder - Cloud Practitioner learning path (training)')
add('Cloud Computing - Unstop | Python - freeCodeCamp; L&amp;T')

pdf_path = OUT / 'Bharath_Gurram_Cloud_Internship_Resume.pdf'
doc = SimpleDocTemplate(str(pdf_path), pagesize=A4, leftMargin=38, rightMargin=38,
    topMargin=33, bottomMargin=32, title='Bharath Gurram | Cloud Engineering Internship Resume',
    author='Bharath Gurram', subject='Cloud computing internship resume', pageCompression=1)
doc.build(story)
reader = PdfReader(str(pdf_path))
text = '\n'.join(page.extract_text() for page in reader.pages)
assert len(reader.pages) == 1, f'Expected one page, got {len(reader.pages)}'
for token in ['BHARATH GURRAM', 'SUMMARY', 'EDUCATION', 'TECHNICAL SKILLS', 'PROJECTS', 'EXPERIENCE', 'RELEVANT TRAINING', 'bharathgurram0757@gmail.com', '+91 7013905441', 'TrialBridge', 'CrimeLens', 'PulseAI', 'CityPulse']:
    assert token in text, f'Missing searchable text: {token}'
assert '\ufffd' not in text and '\x00' not in text

print(f'Created: {pdf_path}\nPages: {len(reader.pages)}\nWords: {len(text.split())}\nSelectable text and required sections: verified')
