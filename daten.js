// Datenanbindung an Supabase. Bietet dieselbe Schnittstelle wie vorher (claude.use("db"|"user"|"assets")),
// damit die Seite selbst kaum geändert werden muss. Lesen darf jeder, Schreiben nur eingetragene Admins.
(()=>{
const {url,key}=window.SUPABASE||{};
if(!url||!key||!window.supabase){window.claude={use:async()=>null};return}
const sb=window.sb=supabase.createClient(url,key);
window.BILD=id=>`${url}/storage/v1/object/public/bilder/${encodeURIComponent(id)}`;

const listeners=new Set();
const loadArtikel=async()=>{const {data,error}=await sb.from("artikel").select("id,data");
  listeners.forEach(([ok,fail])=>error?fail?.(error):ok({docs:data.map(r=>({id:r.id,data:()=>r.data})),metadata:{fromCache:false}}))};
let live=null;
const fail=e=>{throw{message:e.message||"Speichern fehlgeschlagen."}};
const col={
  onSnapshot(ok,f){const l=[ok,f];listeners.add(l);loadArtikel();
    live??=sb.channel("artikel").on("postgres_changes",{event:"*",schema:"public",table:"artikel"},loadArtikel).subscribe();
    return()=>listeners.delete(l)},
  async add(d){const {error}=await sb.from("artikel").insert({data:d});if(error)fail(error);loadArtikel()},
  doc:id=>({
    async set(d){const {error}=await sb.from("artikel").upsert({id,data:d});if(error)fail(error);loadArtikel()},
    async delete(){const {error}=await sb.from("artikel").delete().eq("id",id);if(error)fail(error);loadArtikel()}})
};
const setting=id=>({
  onSnapshot(ok,f){sb.from("einstellungen").select("data").eq("id",id).maybeSingle()
    .then(({data,error})=>error?f?.(error):ok({exists:!!data,data:()=>data?.data}));return()=>{}},
  async set(d){const {error}=await sb.from("einstellungen").upsert({id,data:d});if(error)fail(error)}
});
const db={collection:()=>col,doc:p=>setting(p.split("/")[1])};
const user={async canEdit(){const {data:{session}}=await sb.auth.getSession();if(!session)return false;
  const {data}=await sb.from("admins").select("user_id").eq("user_id",session.user.id).maybeSingle();return !!data}};
const assets={
  async upload(f){const id=crypto.randomUUID()+(f.name.match(/\.[a-z0-9]+$/i)?.[0]||"").toLowerCase();
    const {error}=await sb.storage.from("bilder").upload(id,f,{contentType:f.type,cacheControl:"31536000"});if(error)fail(error);return{id}},
  async delete(id){await sb.storage.from("bilder").remove([id])}
};
window.claude={use:async k=>({db,user,assets})[k]??null};
})();
