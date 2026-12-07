/** Run: DESIGN_TOOLKIT_ROOT=../design-engineering node e2e/support/design-audit.mjs
 * Fully mocked API. No request is allowed to reach the real backend. */
import fs from 'node:fs/promises';
import path from 'node:path';
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
const toolkit=path.resolve(process.env.DESIGN_TOOLKIT_ROOT??'../design-engineering');
const require=createRequire(path.join(toolkit,'package.json'));
const {chromium}=require('playwright');const AxeBuilder=require('@axe-core/playwright').default;
const base=process.env.DESIGN_BASE_URL??'http://127.0.0.1:3105';
const out=path.resolve(process.env.DESIGN_EVIDENCE_DIR??'e2e/design-results');await fs.mkdir(out,{recursive:true});
const config={key:'fixture-config',slug:'certificate',status:'active',application_mode:'internal',form_url:'/fixture',service:{name_fr:'État civil'},operation:{name_fr:'Certificat consulaire'},payment_enabled:false,pricing_type:'free',fees:{normal:null,premium:null}};
const application={key:'fixtureapplication01',service_configuration_key:config.key,status:'draft',payload:{},documents:[],speed_type:'normal',delivery_type:'pickup',applicant_capacity:'self',form_schema:{steps:[{slug:'details',title_fr:'Vos informations',fields:[{field_key:'first_names',type:'text',label_fr:'Prénoms',validation:{isRequired:true},column_span:6},{field_key:'family_name',type:'text',label_fr:'Nom',column_span:6}]},{slug:'documents',title_fr:'Pièces justificatives',fields:[]}]}};
const results=[];let mode='normal',unknown=[];
const browser=await chromium.launch();
async function contextFor(r='citizen',authenticated=true){
 mode='normal';const context=await browser.newContext({locale:'fr-FR',reducedMotion:'reduce'});
 await context.route('**/api/v1/**',async route=>{
  const request=route.request(),url=new URL(request.url()),endpoint=url.pathname.split('/api/v1')[1];let data=[],status=200,message;
  if(endpoint==='/auth/refresh-token'){
   if(!authenticated){status=401;message='Session absente';}else data={access_token:'fixture-token',user:{name:'Awa Koné',email:'fixture@example.test',role:r,email_verified:true},token_type:'Bearer',expires_in:'3600',refresh_expires_in:'86400',remember_me:false};
  }else if(endpoint==='/auth/login'){status=422;message='Adresse e-mail ou mot de passe incorrect.';}
  else if(endpoint==='/services')data=mode==='empty'?[]:[{key:'fixture-service',name_fr:'État civil',configurations:[config,{...config,key:'suspended',slug:'suspended',status:'suspended',form_url:null,operation:{name_fr:'Service suspendu'}}]}];
  else if(endpoint.startsWith('/service-configurations/'))data=config;
  else if(endpoint==='/notifications/unread-count')data={unread_count:0};
  else if(endpoint==='/notifications')data=[];
  else if(endpoint==='/applications'){
   if(mode==='error'){status=503;message='Le service est temporairement indisponible.';}else data=mode==='empty'?[]:[application];
  }else if(endpoint===`/applications/${application.key}`)data=application;
  else if(endpoint.endsWith('/payload'))data=application;
  else if(endpoint.endsWith('/pricing'))data={fee_key:'fixture-fee',currency:'EUR',service_amount_minor:0,platform_amount_minor:0,delivery_amount_minor:0,total_amount_minor:0,speed_type:'normal',delivery_type:'pickup'};
  else if(endpoint.endsWith('/options'))data=application;
  else if(endpoint==='/staff/stats/dashboard')data={total:3,awaiting_review:1,awaiting_signature:1,premium_pending:1,appointments_today:0,by_status:{submitted:1}};
  else if(endpoint==='/admin/stats/dashboard')data={period_days:30,users:{total:3,active:2,by_role:{citizen:2,agent:1}},applications:{total:1,by_status:{draft:1},timeseries:[{date:'2026-12-01',total:1},{date:'2026-12-02',total:0}]},revenue:{paid_count:0,by_currency:{}}};
  else if(endpoint==='/auth/logout')data={};
  else if(!['/staff/applications','/staff/appointments','/admin/users','/admin/audit-logs','/admin/services','/auth/sessions'].some(p=>endpoint.startsWith(p)))unknown.push(endpoint);
  await route.fulfill({status,contentType:'application/json',headers:{'Access-Control-Allow-Origin':base,'Access-Control-Allow-Credentials':'true'},body:JSON.stringify({data,message,meta:{current_page:1,last_page:1,total:Array.isArray(data)?data.length:1}})});
 });return context;
}
async function inspect(page,name){
 await page.evaluate(()=>document.fonts.ready);await page.screenshot({path:path.join(out,`${name}.png`),fullPage:true});
 const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1);
 const errors=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa','wcag22aa']).analyze();
 const result={name,overflow,violations:errors.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)})),incomplete:errors.incomplete.map(v=>v.id)};results.push(result);
 assert.equal(overflow,false,`${name}: overflow`);assert.deepEqual(result.violations,[],`${name}: axe violations`);
}
try{
 const publicContext=await contextFor('citizen',false),page=await publicContext.newPage();
 for(const width of [320,390,768,1440]){
  await page.setViewportSize({width,height:1000});
  for(const route of ['/','/login','/register','/forgot-password','/reset-password','/verify-email']){await page.goto(base+route);await page.locator('h1').waitFor();await inspect(page,`public-${route.replaceAll('/','')||'home'}-${width}`);}
 }
 await page.goto(base+'/login');await page.getByLabel('Adresse e-mail').fill('fixture@example.test');await page.getByLabel('Mot de passe',{exact:false}).first().fill('Example-Password-123');await page.getByRole('button',{name:'Afficher le mot de passe'}).click();assert.equal(await page.locator('input[name=password]').getAttribute('type'),'text');await page.getByRole('button',{name:'Se connecter',exact:true}).click();await page.getByRole('alert').waitFor();await inspect(page,'login-error');await publicContext.close();
 for(const [r,routes] of [['citizen',['/dashboard','/dashboard/services',`/dashboard/applications/${application.key}`,'/dashboard/security']],['agent',['/staff','/staff/applications','/staff/appointments']],['supervisor',['/staff/slots','/staff/team']],['consular_admin',['/admin','/admin/users','/admin/services','/admin/audit-logs']]]){
  const ctx=await contextFor(r),p=await ctx.newPage();
  for(const width of [390,768,1440]){await p.setViewportSize({width,height:1000});for(const route of routes){await p.goto(base+route);await p.locator('#workspace-content h1').waitFor();await p.waitForTimeout(150);await inspect(p,`${r}-${route.split('/').filter(Boolean).join('-')}-${width}`);}}
  if(r==='citizen'){
   await p.setViewportSize({width:390,height:844});await p.goto(base+'/dashboard');await p.locator('#workspace-content h1').waitFor();
   const toggle=p.getByRole('button',{name:'Ouvrir le menu'});await toggle.click();await p.locator('dialog[open]').waitFor();assert.equal(await p.evaluate(()=>document.querySelector('dialog').contains(document.activeElement)),true);await p.keyboard.press('Escape');assert.equal(await toggle.evaluate(e=>e===document.activeElement),true);
   await p.getByRole('button',{name:'Brouillons',exact:true}).click();assert.equal(await p.getByRole('button',{name:'Brouillons',exact:true}).getAttribute('aria-pressed'),'true');
   mode='empty';await p.reload();await p.getByText('Aucune demande ne correspond').waitFor();await inspect(p,'citizen-empty');
   mode='error';await p.reload();await p.getByRole('alert').waitFor();await inspect(p,'citizen-network-error');
   mode='normal';await p.goto(base+`/dashboard/applications/${application.key}`);await p.getByLabel('Prénoms').fill('Awa');await p.getByLabel('Nom',{exact:true}).fill('Koné');await p.getByRole('button',{name:'Suivant',exact:true}).click();await p.getByText('Pièces justificatives',{exact:true}).last().waitFor();await inspect(p,'application-next-step');
  }await ctx.close();
 }
}finally{await browser.close();await fs.writeFile(path.join(out,'report.json'),JSON.stringify({base,scope:'Fully mocked API; no backend writes',results,unknownEndpoints:[...new Set(unknown)],manualScreenReader:'not_run'},null,2));console.log(JSON.stringify({cases:results.length,violations:results.filter(r=>r.violations.length||r.overflow),out},null,2));}
