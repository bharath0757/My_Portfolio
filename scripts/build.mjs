import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateContent, escapeHtml as e } from '../src/content.mjs';
import { documentPage, renderHome, renderProject, renderEditor } from '../src/templates.mjs';
import { minify } from 'terser';

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const output = path.join(root, 'dist');
export async function build(contentOverride, { includeEditor = false } = {}) {
  const data=contentOverride||JSON.parse(await fs.readFile(path.join(root,'content/portfolio.json'),'utf8'));
  const errors=validateContent(data);if(errors.length)throw new Error(errors.join('\n'));
  if(output!==path.resolve(root,'dist')||path.dirname(output)!==root)throw new Error('Invalid build output directory.');
  await fs.rm(output,{recursive:true,force:true});
  await fs.mkdir(path.join(output,'assets'),{recursive:true});
  await fs.cp(path.join(root,'public'),output,{recursive:true});
  for(const file of ['grantha-materials.js','grantha-boot.js','grantha.css','grantha.js','grantha-template.mjs','grantha-scene.js','grantha-page.mjs','finishing.css','project-filter.mjs','project-media.css','cloud-theme.css','cloud-motion.js','styles.css','achievements.css','achievement-filter.mjs','theme.js','app.js','editor.js','content.mjs','templates.mjs'])await fs.copyFile(path.join(root,'src',file),path.join(output,'assets',file));
  await fs.mkdir(path.join(output,'assets/vendor'),{recursive:true});
  for(const file of ['three.module.js','three.core.js']){
    const source=await fs.readFile(path.join(root,'node_modules/three/build',file),'utf8');
    const result=await minify(source,{module:true,compress:true,mangle:true,format:{comments:/@license|@preserve/}});
    await fs.writeFile(path.join(output,'assets/vendor',file),result.code);
  }
  await fs.copyFile(path.join(root,'node_modules/three/LICENSE'),path.join(output,'assets/vendor/three-LICENSE.txt'));
  const write=async(file,text)=>{const dest=path.join(output,file);await fs.mkdir(path.dirname(dest),{recursive:true});await fs.writeFile(dest,text);};
  const title=`${data.profile.name} | The Engineering Grantha`;
  await write('index.html',documentPage(title,data.profile.intro,renderHome(data),'./',{siteUrl:data.profile.siteUrl}));
  for(const project of data.projects)await write(`projects/${project.slug}/index.html`,documentPage(`${project.name} | ${data.profile.name}`,project.summary||project.description,renderProject(data,project),'../../',{page:project.slug,siteUrl:data.profile.siteUrl}));
  // The production editor is rendered only by the authenticated server function.
  // The loopback development server explicitly opts in to the local page.
  if(includeEditor)await write('editor/index.html',documentPage(`Content studio | ${data.profile.name}`,'Edit your portfolio content.',renderEditor(),'../',{editor:true,page:'editor'}));
  await write('content.json',JSON.stringify(data,null,2)+'\n');
  const guide=`<header class="studio-header"><a class="brand" href="./">cloud lab.</a><a href="./editor/">Owner studio</a></header><main id="main" class="container guide"><span class="eyebrow">YOUR PORTFOLIO, UP TO DATE</span><h1>Keep your story current.</h1><h2>Online owner studio</h2><p>Open the owner studio and continue with GitHub as bharath0757. Other accounts cannot access it. The studio stays locked until its GitHub App and production environment are configured.</p><h2>Add a certificate</h2><p>In Achievements or Training, add or edit an entry and choose Upload certificate. PDF, JPEG, PNG, and WebP are supported, up to 3 MB online. Review the attached file, then choose Save &amp; publish. Certificates become public after publishing.</p><h2>Projects and photos</h2><p>Update descriptions, technology stacks, source/demo links, and project categories. Add up to 12 gallery images per project, choose a cover, and describe your photos. Online images must be 3 MB or smaller.</p><h2>Save and publish</h2><p>Save &amp; publish creates one GitHub commit containing your content and attached files. Your connected hosting provider rebuilds that commit. Public changes appear when deployment succeeds. If the source changed elsewhere, export your edits, reload, import, and save again. Sign out when finished.</p><h2>Recruiter details and sharing</h2><p>In Your details, update your target role, availability, quick view skills, Resume, and CV. Set Published site URL to your final HTTPS address for canonical links and social previews.</p><h2>Local editing</h2><p>Run npm run dev on your computer. The local studio uses Save &amp; rebuild and supports certificates up to 12 MB and photos up to 8 MB. Commit content/portfolio.json and public/assets files together. Original certificate uploads are managed by the owner.</p><p style="margin-top:30px"><a href="./editor/">Open owner studio</a></p></main>`;
  await write('editing-guide.html',documentPage('Editing guide | Cloud Lab','How to update and publish your portfolio.',guide,'./',{page:'guide'}));
  await write('404.html',documentPage('Page not found | Cloud Lab','The requested page was not found.',`<main id="main" class="container guide"><span class="eyebrow">404 / OFF THE MAP</span><h1>This page took<br>a different route.</h1><p>Head back to the portfolio to explore the projects.</p><a class="button button-dark" style="margin-top:30px" href="/">Back to the cloud lab ↗</a></main>`,'/',{page:'404'}));
  return {pages:data.projects.length+(includeEditor?4:3),projects:data.projects.length,competitions:data.competitions.length,output};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))console.log(JSON.stringify(await build(),null,2));
