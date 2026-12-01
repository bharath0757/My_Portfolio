import { PROJECT_FILTERS } from './project-filter.mjs';
export const MAX_CONTENT_BYTES = 500000;
export const escapeHtml = (value = '') => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function safeUrl(value = '', { asset = false } = {}) {
  if (!value) return '';
  if (asset && /^(?:assets\/)[a-zA-Z0-9_./-]+$/.test(value) && !value.split('/').includes('..')) return value;
  try { const url = new URL(value); return url.protocol === 'https:' ? url.href : ''; } catch { return ''; }
}
export function validateContent(data) {
  const errors = [];
  const string = (value, path, { required = false, max = 5000 } = {}) => {
    if (typeof value !== 'string' || value.length > max || (required && !value.trim())) errors.push(`${path} must be ${required ? 'a non-empty' : 'a'} string under ${max} characters.`);
  };
  const array = (value, path, max = 50) => { if (!Array.isArray(value) || value.length > max) { errors.push(`${path} must be a list with at most ${max} items.`); return []; } return value; };
  const url = (value, path, asset = false) => { if (value && !safeUrl(value, { asset })) errors.push(`${path} must be an HTTPS URL${asset ? ' or an assets/ file path' : ''}.`); };
  if (!data || typeof data !== 'object' || Array.isArray(data)) return ['Content must be a JSON object.'];
  if (JSON.stringify(data).length > MAX_CONTENT_BYTES) return ['Content file is too large.'];
  if (data.schemaVersion !== 1) errors.push('schemaVersion must be 1.');
  const profile = data.profile || {};
  for (const field of ['name','shortName','role','location','email','phone','github','linkedin','availability','headline','intro','about','resume']) string(profile[field], `profile.${field}`, { required: ['name','shortName','email','headline'].includes(field) });
  if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(profile.email || '')) errors.push('profile.email must be a valid email address.');
  for (const field of ['github','linkedin']) url(profile[field], `profile.${field}`);
  url(profile.resume, 'profile.resume', true);
  if(profile.keySkills!==undefined)for(const item of array(profile.keySkills,'profile.keySkills',10))string(item,'profile.keySkills',{required:true,max:80});
  if(profile.siteUrl!==undefined){string(profile.siteUrl,'profile.siteUrl');url(profile.siteUrl,'profile.siteUrl');}
  if(profile.cv!==undefined){string(profile.cv,'profile.cv');url(profile.cv,'profile.cv',true);}
  const slugs = new Set();
  for (const [i, project] of array(data.projects, 'projects', 100).entries()) {
    const path = `projects[${i}]`;
    if (!project || typeof project !== 'object') { errors.push(`${path} must be an object.`); continue; }
    if(project.filters!==undefined)for(const filter of array(project.filters,`${path}.filters`,4))if(!PROJECT_FILTERS.includes(filter))errors.push(`${path}.filters must use Cloud, AI, Full Stack, or Frontend.`);
    if(project.featured!==undefined&&typeof project.featured!=='boolean') errors.push(`${path}.featured must be true or false.`);
    if(project.collectionGroup!==undefined&&!['','application','exercise','experiment'].includes(project.collectionGroup)) errors.push(`${path}.collectionGroup must be application, exercise, or experiment (or empty for automatic grouping).`);
    if(project.architectureNote!==undefined)string(project.architectureNote,`${path}.architectureNote`);
    if(project.caseStudy!==undefined){
      const study=project.caseStudy;
      if(!study||typeof study!=='object'||Array.isArray(study))errors.push(`${path}.caseStudy must be an object.`);
      else{
        for(const field of ['problem','ownership','testing','limitations'])string(study[field],`${path}.caseStudy.${field}`);
        for(const field of ['implementation','challenges'])for(const [j,item] of array(study[field],`${path}.caseStudy.${field}`,15).entries())string(item,`${path}.caseStudy.${field}[${j}]`);
        if(study.evidence!==undefined)for(const [j,item] of array(study.evidence,`${path}.caseStudy.evidence`,12).entries()){
          const evidencePath=`${path}.caseStudy.evidence[${j}]`;
          if(!item||typeof item!=='object'||Array.isArray(item)){errors.push(`${evidencePath} must be an object.`);continue;}
          string(item.label,`${evidencePath}.label`,{required:true});string(item.url,`${evidencePath}.url`,{required:true});url(item.url,`${evidencePath}.url`);
        }
      }
    }
    if(project.visibility!==undefined&&!['public','private'].includes(project.visibility)) errors.push(`${path}.visibility must be public or private.`);
    if(project.visibility==='private'&&project.repository) errors.push(`${path}: private projects must not display a public source link.`);
    for (const field of ['slug','name','category','summary','description','status','year','deployment','cloudFocus','repository','demo','image','imageAlt']) string(project[field], `${path}.${field}`, { required: ['slug','name','description'].includes(field) });
    if (!/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(project.slug || '') || ['editor','assets','projects'].includes(project.slug) || slugs.has(project.slug)) errors.push(`${path}.slug must be unique and contain lowercase letters, digits, or single hyphens.`);
    slugs.add(project.slug);
    for (const field of ['tags','tools','contributions']) for (const [j,item] of array(project[field], `${path}.${field}`, 30).entries()) string(item, `${path}.${field}[${j}]`);
    for (const field of ['repository','demo']) url(project[field], `${path}.${field}`);
    url(project.image, `${path}.image`, true);
    if(project.stack!==undefined)for(const [j,item] of array(project.stack,`${path}.stack`,30).entries())string(item,`${path}.stack[${j}]`);
    if(project.images!==undefined)for(const [j,image] of array(project.images,`${path}.images`,12).entries()){
      if(!image||typeof image!=='object'){errors.push(`${path}.images[${j}] must be an object.`);continue;}
      string(image.src,`${path}.images[${j}].src`,{required:true});url(image.src,`${path}.images[${j}].src`,true);
      string(image.alt,`${path}.images[${j}].alt`);if(image.caption!==undefined)string(image.caption,`${path}.images[${j}].caption`);
    }
    const componentIds = new Set();
    for (const [j, node] of array(project.architecture, `${path}.architecture`, 8).entries()) {
      if (!node || typeof node !== 'object') { errors.push(`${path}.architecture[${j}] must be an object.`); continue; }
      for (const field of ['id','name','technology','detail']) string(node[field], `${path}.architecture[${j}].${field}`, { required: true });
      if (!/^[a-z][a-z0-9-]*$/.test(node.id || '') || componentIds.has(node.id)) errors.push(`${path}.architecture[${j}].id must be a unique lowercase ID.`);
      componentIds.add(node.id);
    }
    if(project.architectureEdges!==undefined)for(const [j,edge] of array(project.architectureEdges,`${path}.architectureEdges`,24).entries()){
      const edgePath=`${path}.architectureEdges[${j}]`;
      if(!edge||typeof edge!=='object'||Array.isArray(edge)){errors.push(`${edgePath} must be an object.`);continue;}
      for(const field of ['from','to','label'])string(edge[field],`${edgePath}.${field}`,{required:true});
      if(!componentIds.has(edge.from)||!componentIds.has(edge.to)||edge.from===edge.to)errors.push(`${edgePath} must connect two different existing component IDs.`);
    }
  }
  for (const [i, group] of array(data.skills, 'skills', 12).entries()) {
    if (!group || typeof group !== 'object') { errors.push(`skills[${i}] must be an object.`); continue; }
    for (const field of ['name','label','evidence']) string(group[field], `skills[${i}].${field}`);
    for (const item of array(group.items, `skills[${i}].items`, 30)) string(item, `skills[${i}].items`);
  }
  for (const [key, fields] of [['journey',['title','organization','period','description','kind']], ['training',['title','provider','type']], ['competitions',['name','organizer','date','result','description','link','category']]]) {
    for (const [i, item] of array(data[key], key, 50).entries()) {
      if (!item || typeof item !== 'object') { errors.push(`${key}[${i}] must be an object.`); continue; }
      for (const field of fields) string(item[field], `${key}[${i}].${field}`);
      if(key==='journey'&&item.certificate!==undefined){string(item.certificate,`${key}[${i}].certificate`);url(item.certificate,`${key}[${i}].certificate`,true);}
      if(key==='training'){for(const field of ['date','credentialId','certificate','certificateFile'])if(item[field]!==undefined)string(item[field], `${key}[${i}].${field}`);url(item.certificate, `${key}[${i}].certificate`, true);}
      if (key === 'competitions') { for(const field of ['certificate','thumbnail']) { if(item[field]!==undefined) { string(item[field], `${key}[${i}].${field}`); url(item[field], `${key}[${i}].${field}`, true); } } string(item.name, `${key}[${i}].name`, {required: true}); url(item.link, `${key}[${i}].link`); if (item.date && (!/^\d{4}-\d{2}-\d{2}$/.test(item.date) || !Number.isFinite(Date.parse(item.date+'T00:00:00Z')) || new Date(item.date+'T00:00:00Z').toISOString().slice(0,10)!==item.date)) errors.push(`${key}[${i}].date must be a valid calendar date using YYYY-MM-DD.`); }
    }
  }
  string(data.competitionIntro, 'competitionIntro');
  return errors;
}
