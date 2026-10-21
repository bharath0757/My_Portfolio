import { escapeHtml as e, safeUrl } from './content.mjs';

export function deploymentFlow() {
  return `<figure class="deployment-flow"><figcaption><span class="eyebrow">FROM IDEA TO INFRASTRUCTURE</span><strong>Build. Package. Deploy.</strong><p>A small illustration of the engineering journey.</p></figcaption><svg viewBox="0 0 500 290" role="img" aria-labelledby="flow-title flow-desc"><title id="flow-title">Source code to container to cloud</title><desc id="flow-desc">Source files are packaged into a container image, then deployed to a cloud runtime. This illustration is not a deployment status indicator.</desc><defs><linearGradient id="flow-fill" x2="1" y2="1"><stop stop-color="var(--surface)"/><stop offset="1" stop-color="var(--soft)"/></linearGradient></defs><path class="flow-track" d="M124 110H250V205H374V110"/><path class="flow-signal" d="M124 110H250V205H374V110"/><g class="flow-node"><rect x="24" y="58" width="150" height="104" rx="15"/><path d="m78 88-19 18 19 18m44-36 19 18-19 18m-15-42-14 44"/><text x="99" y="190">SOURCE CODE</text></g><g class="flow-node"><rect x="202" y="157" width="96" height="96" rx="15"/><path d="m222 185 28-14 28 14v32l-28 14-28-14Zm0 0 28 14 28-14m-28 14v32"/><text x="250" y="279">CONTAINER</text></g><g class="flow-node"><rect x="326" y="58" width="150" height="104" rx="15"/><path d="M375 123h-12a16 16 0 0 1-1-32 23 23 0 0 1 44-4 19 19 0 1 1 4 36h-12m-11 7V99m-9 9 9-9 9 9"/><text x="401" y="190">CLOUD RUNTIME</text></g></svg><div class="flow-footnote"><span aria-hidden="true">&lt;/&gt;</span><span>Source control · Reproducible builds · Health checks</span></div></figure>`;
}

export function architectureExplorer(project) {
  const nodes = project.architecture;
  if (!nodes.length) return '';
  const edges = project.architectureEdges || [];
  const columns = nodes.length > 4 ? 3 : 2;
  const rows = Math.ceil(nodes.length / columns);
  const width = 900, height = rows * 145;
  const position = id => {
    const index = nodes.findIndex(node => node.id === id);
    return [(index % columns + .5) * width / columns, (Math.floor(index / columns) + .5) * 145];
  };
  const connectors = edges.map(edge => {
    const [x1,y1] = position(edge.from), [x2,y2] = position(edge.to);
    const dx=x2-x1,dy=y2-y1;
    const halfWidth=width/columns/2-15,halfHeight=61;
    const fraction=1/Math.max(Math.abs(dx)/halfWidth,Math.abs(dy)/halfHeight);
    return `<path d="M${x1+dx*fraction} ${y1+dy*fraction}L${x2-dx*fraction} ${y2-dy*fraction}" data-from="${e(edge.from)}" data-to="${e(edge.to)}" marker-end="url(#architecture-arrow)"/>`;
  }).join('');
  const connections = edges.map(edge=>`<li><strong>${e(nodes.find(n=>n.id===edge.from)?.name)}</strong> → <strong>${e(nodes.find(n=>n.id===edge.to)?.name)}</strong><span>${e(edge.label)}</span></li>`).join('');
  return `<section class="architecture" id="architecture" aria-labelledby="architecture-title"><div class="architecture-header"><div><span class="eyebrow">UNDER THE HOOD</span><h2 id="architecture-title">${edges.length?'Follow the architecture':'Explore the components'}<span>.</span></h2></div><p>Select a component. Use arrow keys to move.</p></div><div class="architecture-tabs ${edges.length?'diagram-map':''}" style="--diagram-columns:${columns}" role="tablist" aria-label="Project components" hidden>${edges.length?`<svg class="diagram-connections" viewBox="0 0 ${width} ${height}" preserveAspectRatio="none" aria-hidden="true"><defs><marker id="architecture-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="m0 0 10 5-10 5Z"/></marker></defs>${connectors}</svg>`:''}${nodes.map((node,i)=>`<button type="button" role="tab" id="tab-${e(node.id)}" data-node="${e(node.id)}" aria-controls="panel-${e(node.id)}" aria-selected="${i===0}" tabindex="${i===0?0:-1}"><span class="micro">${String(i+1).padStart(2,'0')}</span><strong>${e(node.name)}</strong><small>${e(node.technology)}</small></button>`).join('')}</div>${nodes.map(node=>`<div class="architecture-panel" id="panel-${e(node.id)}" role="tabpanel" aria-labelledby="tab-${e(node.id)}" tabindex="0"><div><h3>${e(node.name)} / ${e(node.technology)}</h3><p>${e(node.detail)}</p></div></div>`).join('')}${edges.length?`<details class="architecture-relationships"><summary>Read all ${edges.length} connections</summary><ul>${connections}</ul></details>`:''}<p class="diagram-note">${e(project.architectureNote || 'Component overview based on the project description. It does not represent a verified production network.')}</p></section>`;
}

export function caseNavigation(project) {
  if (!project.caseStudy) return '';
  return `<nav class="case-navigation" aria-label="Case study sections"><a href="#problem">Problem</a>${project.architecture.length?'<a href="#architecture">Architecture</a>':''}<a href="#implementation">Implementation</a><a href="#testing">Testing</a><a href="#delivery">Deployment</a><a href="#limitations">Limitations</a></nav>`;
}

export function engineeringProblem(project) {
  const study=project.caseStudy;
  return study?`<section class="engineering-section problem-section" id="problem"><span class="eyebrow">THE PROBLEM</span><h2>Why this build exists<span>.</span></h2><p>${e(study.problem)}</p><div class="ownership-note"><h3>My role &amp; attribution</h3><p>${e(study.ownership)}</p></div></section>`:'';
}

export function engineeringDetails(project) {
  const study=project.caseStudy;
  if (!study) return '';
  return `<section class="engineering-section" id="implementation"><span class="eyebrow">ENGINEERING DECISIONS</span><h2>Inside the implementation<span>.</span></h2><ol class="implementation-list">${study.implementation.map((item,i)=>`<li><span class="micro">${String(i+1).padStart(2,'0')}</span><p>${e(item)}</p></li>`).join('')}</ol><h3>Challenges &amp; tradeoffs</h3><ul class="engineering-challenges">${study.challenges.map(item=>`<li>${e(item)}</li>`).join('')}</ul></section><section class="engineering-section verification-section" id="testing"><span class="eyebrow">VERIFICATION</span><h2>What was checked<span>.</span></h2><p>${e(study.testing)}</p></section>`;
}

export function engineeringLimits(project) {
  const study=project.caseStudy;
  if (!study) return '';
  return `<section class="engineering-section limitations-section" id="limitations"><span class="eyebrow">SCOPE &amp; NEXT STEPS</span><h2>The current boundary<span>.</span></h2><p>${e(study.limitations)}</p>${study.evidence?.length?`<div class="case-evidence"><h3>Source evidence</h3><ul>${study.evidence.filter(item=>safeUrl(item.url)).map(item=>`<li><a href="${e(safeUrl(item.url))}" target="_blank" rel="noopener noreferrer">${e(item.label)} <span aria-hidden="true">↗</span></a></li>`).join('')}</ul></div>`:''}</section>`;
}

export function containerShowcase(base='./') {
  return `<section class="deployment-showcase section" id="cloud-lab" aria-labelledby="deployment-heading"><div class="container"><div class="section-heading"><div><span class="eyebrow">CLOUD ENGINEERING / DEPLOYMENT LAB</span><h2 id="deployment-heading">A container is<br>just the beginning<span>.</span></h2></div><p>CrimeLensAI's committed deployment configuration, with the operating details that matter.</p></div><div class="deployment-status"><span class="tag">Implemented in source</span><span>Container configuration and CI workflow reviewed 21 Oct 2026. A successful cloud rollout has not been verified here.</span></div><div class="deployment-grid"><div><h3>Local container topology</h3><p>The web container talks to a FastAPI gateway. Internal extraction, graph, ingestion, and audit services use Compose DNS. PostgreSQL and Neo4j persist data in named volumes.</p><a class="text-link" href="${base}projects/crimelens/#architecture">Explore the service architecture →</a><h3>Environment &amp; startup</h3><p>Use a local environment file for required secrets. Migrations complete before the API and ledger start. Only the web and API bind to the host, on loopback by default; internal services have no published host ports.</p><details><summary>Reproduce the configured local stack</summary><pre><code>docker compose config --quiet
docker compose up -d --build --wait
docker compose ps
docker compose logs --tail=100 api extraction
curl http://127.0.0.1:8000/health</code></pre><p>Run in the CrimeLensAI checkout after filling its environment file. Keep values local. These are reproducibility instructions, not a record of a successful run.</p></details></div><div><h3>Health checks that mean something</h3><p>PostgreSQL uses pg_isready. Extraction requires the spaCy model to be loaded. The web checks /healthz. The API /health covers PostgreSQL and delivery workers; it does not establish downstream service health.</p><h3>Troubleshooting sequence</h3><ol class="troubleshooting-list"><li>Check Compose status and the failing service's logs.</li><li>Check database readiness and successful migration bootstrap before API startup.</li><li>For degraded extraction, check the NLP model and the spacy_model_loaded health field.</li><li>For frontend API failures, check the HTTPS API origin and allowed frontend origins. The Render guide specifies the origin without /api/v1.</li></ol></div></div><div class="pipeline-note"><span class="eyebrow">CI IMPLEMENTED / CLOUD RELEASE UNVERIFIED</span><h3>Checks before a release</h3><p>GitHub Actions defines frontend tests and build, Python service suites, lint, synthetic-data validation, and an isolated Compose smoke job. The smoke job exercises FIR processing, PostgreSQL/Neo4j integration, and audit verification. This describes the committed workflow; a passing workflow run was not confirmed in this review.</p><p>Render backend and Vercel frontend release instructions are committed. Automated promotion, production monitoring, and rollback execution remain unverified.</p><div class="deployment-evidence"><a href="https://github.com/bharath0757/CrimeLensAI/blob/main/docker-compose.yml" target="_blank" rel="noopener noreferrer">Compose source ↗</a><a href="https://github.com/bharath0757/CrimeLensAI/blob/main/.github/workflows/ci.yml" target="_blank" rel="noopener noreferrer">CI workflow ↗</a><a href="https://github.com/bharath0757/CrimeLensAI/blob/main/deployment/render/README.md" target="_blank" rel="noopener noreferrer">Release checklist ↗</a></div></div></div></section>`;
}
