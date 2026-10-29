from pathlib import Path
from xml.sax.saxutils import escape
import json, shutil
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, KeepTogether, PageBreak
from pypdf import PdfReader

root=Path(__file__).resolve().parents[1]
data=json.loads((root/'content/portfolio.json').read_text(encoding='utf-8'))
profile=data['profile']; projects={p['slug']:p for p in data['projects']}
out=root/'public/assets/Bharath_Gurram_CV.pdf'
pdfmetrics.registerFont(TTFont('CVArial','C:/Windows/Fonts/arial.ttf'))
pdfmetrics.registerFont(TTFont('CVArialBold','C:/Windows/Fonts/arialbd.ttf'))
pdfmetrics.registerFontFamily('CVArial',normal='CVArial',bold='CVArialBold')
ink=colors.HexColor('#152643');blue=colors.HexColor('#2459ac');muted=colors.HexColor('#50617a')
styles={
'name':ParagraphStyle('name',fontName='CVArialBold',fontSize=25,leading=28,textColor=ink,spaceAfter=6),
'role':ParagraphStyle('role',fontName='CVArial',fontSize=11,leading=15,textColor=blue,spaceAfter=8),
'contact':ParagraphStyle('contact',fontName='CVArial',fontSize=9,leading=12,textColor=muted,spaceAfter=3),
'section':ParagraphStyle('section',fontName='CVArialBold',fontSize=11,leading=15,textColor=blue,spaceBefore=12,spaceAfter=6,keepWithNext=True),
'title':ParagraphStyle('title',fontName='CVArialBold',fontSize=12,leading=16,textColor=ink,spaceAfter=5,keepWithNext=True),
'body':ParagraphStyle('body',fontName='CVArial',fontSize=10,leading=13,textColor=ink,spaceAfter=7),
'small':ParagraphStyle('small',fontName='CVArial',fontSize=9,leading=11.5,textColor=muted,spaceAfter=5),
}
def clean(s):return str(s).replace('\u2011','-').replace('\u2013','-').replace('\u2014','-').replace(' · ',' | ')
def p(text,style='body'):return Paragraph(clean(text),styles[style])
def esc(s):return escape(clean(s))
def link(url,label=None):return '<link href="'+escape(url,{'"':'&quot;'})+'" color="#2459ac">'+esc(label or url)+'</link>'
story=[]
story += [p(esc(profile['name']).upper(),'name'),p('Cloud Engineering Internship Candidate | Full-stack Projects | Python &amp; AWS','role')]
story += [p(esc(profile['location'])+' | '+esc(profile['phone']),'contact'),p(link('mailto:'+profile['email'],profile['email']),'contact'),p(link(profile['github'],'GitHub: bharath0757')+' &nbsp; | &nbsp; '+link(profile['linkedin'],'LinkedIn: Gurram Bharath'),'contact')]
story += [p('PROFILE','section'),p(esc(profile['intro']+' '+profile['about']))]
story.append(p('EDUCATION','section'))
for item in data['journey']:
    if item['kind']=='Education':story += [p(esc(item['title']),'title'),p(esc(item['organization']+' | '+item['period']),'small'),p(esc(item['description']))]
story.append(p('EXPERIENCE & TRAINING PLACEMENT','section'))
for item in data['journey']:
    if item['kind']!='Education':story += [p(esc(item['title']),'title'),p(esc(item['organization']+' | '+item['period']),'small'),p(esc(item['description']))]
story.append(p('TECHNICAL SKILLS','section'))
skills=[('Cloud foundations','AWS EC2, S3, IAM, Lambda; IaaS, PaaS, SaaS; Google Cloud Run working knowledge'),('Development & delivery','Python, JavaScript, TypeScript, Git, GitHub, Docker, Vercel'),('Web & data','React, Next.js, FastAPI, Express, PostgreSQL, Neo4j, MongoDB, Supabase Auth'),('Applied AI','NLP entity extraction, spaCy, Claude API and Gemini API integration; document-processing workflows')]
for label,items in skills:story.append(p('<b>'+esc(label)+':</b> '+esc(items)))
story.append(p('COURSES & CONTINUOUS LEARNING','section'))
for item in data['training']:
    story.append(p(esc(item['title'])+' - '+esc(' | '.join(x for x in [item.get('provider'),item.get('type')] if x)),'small'))

def project_block(slug,short=False):
    project=projects[slug]
    items=[p(esc(project['name']),'title'),p(esc(project['summary']),'small')]
    if slug=='trialbridge':
        overview='Collaborated on a clinical-research prototype for HackSprint 2026, bringing together participant screening, trial protocols, e-consent workflows, and research dashboards. Contributed to asynchronous FastAPI endpoints, MongoDB schemas, Gemini-assisted eligibility analysis, and React/Three.js interfaces. Simulation and some dashboard views are illustrative; the system is not clinically validated.'
    elif slug=='quizora':
        overview='Learning platform with configurable timed and untimed quizzes, explanations, review marks, hints, results and account progress. React and TypeScript power the interface; Supabase Auth and PostgreSQL functions manage identity, scoring, deadlines and saved progress. Vercel hosts the web app. Optional Study Kit and guest-mode features require their own deployment setup.'
    elif slug=='crimelens':
        overview='Collaborative case-analysis prototype combining extracted entities, graph relationships and a hash-chained audit ledger. My documented team responsibility is entity extraction, fuzzy matching and entity resolution. React interfaces connect to FastAPI services; PostgreSQL and Neo4j support relational and graph data. Docker Compose defines the service boundaries.'
    else:overview=project['description'].split('\n\n')[0]
    items.append(p(esc(overview)))
    items.append(p('<b>Stack:</b> '+esc(', '.join(project['tools']))))
    if slug not in ['trialbridge','quizora','crimelens']:items.append(p('<b>Implementation:</b> '+esc(project['contributions'][0]),'small'))
    if project.get('demo'):items.append(p('<b>Live app:</b> '+link(project['demo']),'small'))
    if project.get('repository'):items.append(p('<b>Source:</b> '+link(project['repository']),'small'))
    elif project.get('visibility')=='private':items.append(p('Source repository is private.','small'))
    items.append(Spacer(1,15))
    return KeepTogether(items)

story += [PageBreak(),p('SELECTED PROJECT EXPERIENCE','section')]
for slug in ['trialbridge','quizora']:story.append(project_block(slug))
story += [PageBreak(),p('SELECTED PROJECT EXPERIENCE / CONTINUED','section')]
for slug in ['crimelens','forge-iq']:story.append(project_block(slug))
story += [PageBreak(),p('SELECTED PROJECT EXPERIENCE / CONTINUED','section')]
for slug in ['floodguard','focusmate','gb-cinemas']:story.append(project_block(slug))
story.append(p('ADDITIONAL WORK','section'))
others=[projects[k]['name'] for k in ['trustguard','swasthyasetu','citypulse','apex-stadium','quiz-app']]
story.append(p(esc(', '.join(others))+'. Further frontend and Python exercises are included in the portfolio.','small'))

def footer(canvas,doc):
    canvas.saveState();width,height=A4
    canvas.setStrokeColor(colors.HexColor('#dbe4ef'));canvas.line(45,39,width-45,39)
    canvas.setFont('CVArial',8);canvas.setFillColor(muted)
    canvas.drawString(45,26,'BHARATH GURRAM | CURRICULUM VITAE')
    canvas.drawRightString(width-45,26,str(doc.page));canvas.restoreState()
doc=SimpleDocTemplate(str(out),pagesize=A4,rightMargin=45,leftMargin=45,topMargin=38,bottomMargin=53,title='Bharath Gurram - Curriculum Vitae',author='Bharath Gurram')
doc.build(story,onFirstPage=footer,onLaterPages=footer)
reader=PdfReader(str(out));print('CV pages:',len(reader.pages))
for i,page in enumerate(reader.pages):print('Page',i+1,'characters:',len(page.extract_text()))
assert 'TrialBridge' in ''.join(page.extract_text() for page in reader.pages)
