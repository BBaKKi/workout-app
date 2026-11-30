const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict'),{webcrypto}=require('node:crypto');
const root=path.join(__dirname,'..'),sw=fs.readFileSync(path.join(root,'sw.js'),'utf8'),source=fs.readFileSync(path.join(root,'app.js')),html=fs.readFileSync(path.join(root,'index.html'));
async function run(){
 const listeners={},items=new Map();let mode='normal',opensFail=false,putsFail=false,fetches=0;
 const cache={async match(url){return items.get(String(url))?.clone();},async put(url,r){if(putsFail)throw Error('quota');items.set(String(url),r.clone());}};
 const scope='https://example.test/workout-app/';
 const self={registration:{scope},location:new URL(scope),clients:{claim:async()=>{}},addEventListener:(k,fn)=>listeners[k]=fn};
 const caches={open:async()=>{if(opensFail)throw Error('storage');return cache;},keys:async()=>[],delete:async()=>true};
 const fetch=async url=>{fetches++;if(mode==='offline')throw Error('offline');if(mode==='mixed')return new Response('different release');return new Response(String(url).endsWith('index.html')?html:source);};
 vm.runInNewContext(sw,{self,caches,fetch,crypto:webcrypto,Response,URL,Uint8Array});
 const request=(file,mode='cors')=>new Promise((resolve,reject)=>{let handled=false;listeners.fetch({request:{url:new URL(file,scope).href,method:'GET',mode},respondWith(p){handled=true;Promise.resolve(p).then(resolve,reject);}});if(!handled)resolve(null);});
 let r=await request('app.js');assert.equal(await r.text(),source.toString());assert.equal(items.has(scope+'app.js'),true);
 mode='offline';const before=fetches;r=await request('app.js');assert.equal(await r.text(),source.toString());assert.equal(fetches,before);
 items.clear();r=await request('','navigate');assert.equal(r.status,503);assert.match(await r.text(),/Safari 웹사이트 데이터를 삭제하지/);
 assert.equal((await request('app.js')).type,'error');
 mode='mixed';assert.equal((await request('app.js')).type,'error');assert.equal(items.size,0);assert.equal((await request('','navigate')).status,503);
 mode='normal';opensFail=true;r=await request('app.js');assert.equal(await r.text(),source.toString());assert.equal(items.size,0);
 opensFail=false;putsFail=true;r=await request('app.js');assert.equal(await r.text(),source.toString());assert.equal(items.size,0);
 putsFail=false;r=await request('','navigate');assert.equal(await r.text(),html.toString());assert.equal(items.has(scope+'index.html'),true);assert.equal(await request('unlisted.js'),null);
 let reason;const w={AppStartup:{fail:r=>reason=r}};Object.defineProperty(w,'localStorage',{get(){throw Error('SecurityError');}});
 vm.runInNewContext(fs.readFileSync(path.join(root,'storage.js'),'utf8'),{window:w});
 assert.equal(reason,'storage');for(const key of ['get','set','list','delete'])await assert.rejects(w.storage[key]('test','test'),/SecurityError/);
 console.log('PASS: cache repair, offline recovery, mixed-release rejection, cache access/write failures, navigation repair, inaccessible storage');
}
run().catch(e=>{console.error(e);process.exitCode=1;});
