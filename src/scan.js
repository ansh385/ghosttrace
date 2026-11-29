import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';

const SKIP = new Set(['node_modules','.git','.next','dist','build','coverage','.venv','venv','vendor']);
const SECRET = [
  ['Possible API key',/(?:api[_-]?key|secret|token)\s*[:=]\s*['"][A-Za-z0-9_\-\/+=]{16,}['"]/i],
  ['Private key block',/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/],
  ['AWS access key',/\bAKIA[0-9A-Z]{16}\b/],
  ['Credential URL',/https?:\/\/[^/\s:@]+:[^/\s:@]+@/i]
];
const MAX = 2 * 1024 * 1024;
async function walk(root, dir, out) {
  for (const e of await fs.readdir(dir,{withFileTypes:true})) {
    if (SKIP.has(e.name) || e.name.startsWith('.ghosttrace')) continue;
    const p=path.join(dir,e.name);
    if(e.isDirectory()) await walk(root,p,out);
    else if(e.isFile()) { const s=await fs.stat(p); out.push({path:path.relative(root,p).split(path.sep).join('/'),full:p,size:s.size}); }
  }
}
function stack(paths) {
 const s=new Set();
 if(paths.some(p=>p.endsWith('package.json')))s.add('Node.js');
 if(paths.some(p=>p.includes('vite.config.')))s.add('Vite');
 if(paths.some(p=>p.includes('next.config.')))s.add('Next.js');
 if(paths.some(p=>p.endsWith('tsconfig.json')))s.add('TypeScript');
 if(paths.some(p=>p.endsWith('requirements.txt')||p.endsWith('pyproject.toml')))s.add('Python');
 if(paths.some(p=>p.endsWith('Cargo.toml')))s.add('Rust');
 if(paths.some(p=>p.endsWith('go.mod')))s.add('Go');
 if(paths.some(p=>p.endsWith('pom.xml')||p.endsWith('build.gradle')))s.add('Java');
 return [...s];
}
export async function scanProject(input='.') {
 const root=path.resolve(input);
 if(!(await fs.stat(root)).isDirectory()) throw new Error('Target must be a directory.');
 const files=[]; await walk(root,root,files);
 const paths=files.map(f=>f.path);
 const textFiles=files.filter(f=>/\.(js|jsx|ts|tsx|mjs|cjs|json|md|env|yml|yaml|toml|py|go|java|html|css)$/i.test(f.path)&&f.size<=MAX);
 const contents=new Map();
 for(const f of textFiles){try{contents.set(f.path,await fs.readFile(f.full,'utf8'));}catch{}}
 const secrets=[];
 for(const [file,txt] of contents){if(file.endsWith('.env.example')||file.endsWith('.env.sample'))continue;txt.split(/\r?\n/).forEach((line,i)=>{for(const [type,re] of SECRET){if(re.test(line)){secrets.push({file,line:i+1,type,preview:line.trim().slice(0,120)});break;}});}
 const duplicateMap=new Map();
 for(const f of files){if(!f.size||f.size>MAX)continue;const h=crypto.createHash('sha1').update(await fs.readFile(f.full)).digest('hex();'.slice(0,-1));const g=duplicateMap.get(h)||[];g.push(f.path);duplicateMap.set(h,g);}
 const duplicateFiles=[...duplicateMap.values()].filter(g=>g.length>1);
 const largeFiles=files.filter(f=>f.size>=512000).sort((a,b)=>b.size-a.size).slice(0,20).map(f=>({path:f.path,size:f.size}));
 let pkg={};try{pkg=JSON.parse(contents.get('package.json')||'{}')}catch{}
 const deps={...(pkg.dependencies||{}),...(pkg.devDependencies||{})};const depNames=Object.keys(deps);
 const combined=[...contents.values()].join('\n');
 const unusedDependencies=depNames.filter(d=>!combined.includes(d));
 const unresolvedImports=[];
 const importRe=/(?:from\s*|import\s*)['"]([^'"]+)['"]/g;
 for(const [file,txt] of contents){if(!/\.(js|jsx|ts|tsx|mjs|cjs)$/.test(file))continue;let m;while((m=importRe.exec(txt))){if(!m[1].startsWith('.'))continue;const base=path.posix.normalize(path.posix.join(path.posix.dirname(file),m[1]));const candidates=[base,...['.js','.jsx','.ts','.tsx','.mjs','.cjs','.json'].map(x=>base+x),...['index.js','index.jsx','index.ts','index.tsx'].map(x=>path.posix.join(base,x))];if(!candidates.some(c=>paths.includes(c)))unresolvedImports.push({from:file,import:m[1]});}}
 const envFiles=files.filter(f=>/(^|\/)\.env(?:$|\.)/.test(f.path)&&!(/\.example$|\.sample$/.test(f.path))).map(f=>f.path);
 const gitDetected=await fs.access(path.join(root,'.git')).then(()=>true).catch(()=>false);
 const findings=[{id:'secrets',severity:'critical',count:secrets.length,label:'Possible exposed secrets'},{id:'unresolved',severity:'high',count:unresolvedImports.length,label:'Unresolved local imports'},{id:'unused',severity:'medium',count:unusedDependencies.length,label:'Possibly unused dependencies'},{id:'duplicates',severity:'low',count:duplicateFiles.length,label:'Duplicate file groups'},{id:'large',severity:'low',count:largeFiles.length,label:'Large files (500 KB+)'},{id:'env',severity:'medium',count:envFiles.length,label:'Environment files in project'}];
 let healthScore=100;healthScore-=Math.min(35,secrets.length*15);healthScore-=Math.min(20,unresolvedImports.length*4);healthScore-=Math.min(15,unusedDependencies.length*2);healthScore-=Math.min(10,duplicateFiles.length*3);healthScore-=Math.min(10,largeFiles.length*2);healthScore-=Math.min(10,envFiles.length*5);healthScore=Math.max(0,healthScore);
 return {scannedAt:new Date().toISOString(),root,projectName:pkg.name||path.basename(root),files:files.length,totalBytes:files.reduce((a,f)=>a+f.size,0),stack:stack(paths),dependencies:depNames.length,gitDetected,healthScore,findings,secrets,unresolvedImports:unresolvedImports.slice(0,100),unusedDependencies,duplicateFiles,largeFiles,envFiles};
}
