import {player} from "./player";
import {system} from "./system";
const base = "../BBLL1.5.2/apktool/";
const net = "smali/com/xx/blbl/network/";
const patched = new Set<string>();
async function edit(path: string, fn: (s:string)=>string) {
  const src = await Bun.file((patched.has(path) ? "work/" : base)+path).text();
  patched.add(path);
  const out = fn(src);
  if (src === out) throw Error("Patch mismatch: "+path);
  await Bun.write("work/"+path,out);
}
await edit("AndroidManifest.xml", s => s.replace('package="com.xx.blbl"', 'package="tv.piliplus.bbll"')
 .replace(/com\.xx\.blbl\.(androidx-startup|firebaseinitprovider|DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION)/g,'tv.piliplus.bbll.$1'));
await edit("res/values/strings.xml",s=>s.replace('name="app_name">BBLL<','name="app_name">哔哩哔哩<'));
const method = await Bun.file("intercept.smali").text();
await edit(net+"NetworkManager$HeaderInterceptor.smali",s=>s.replace(/\.method public intercept[^]*?\.end method/,()=>method));
await edit(net+"WbiGenerator.smali",s=>s.replace(/(\.method public final generatorWbi.*\n)[^]*?\.end method/,'$1    .locals 0\n    return-object p1\n.end method'));

// The retired channel endpoint accepted an opaque offset. Pass title and page
// through its existing Retrofit slots, then convert to WBI search in Api.
await edit("smali/com/xx/blbl/ui/fragment/detail/f.smali",s=>s
 .replace("detail/g;->R0:","detail/g;->T0:")
 .replace("iget v4, p1, Lcom/xx/blbl/ui/fragment/detail/g;->Q0:I","iget v4, p0, Lcom/xx/blbl/ui/fragment/detail/f;->$page:I"));
await edit(net+"response/GetVideoByChannelWrapper.smali",s=>s.replace('value = ""','value = "has_more"'));
const apiUA = "Ltv/piliplus/Api;->UA:Ljava/lang/String;";
await edit(net+"NetworkManager.smali",s=>s
 .replace('Level;->BODY:', 'Level;->NONE:')
 .replace(/const-string v4, "Mozilla[^]*?iput-object v5, p0, Lcom\/xx\/blbl\/network\/NetworkManager;->currentUA:Ljava\/lang\/String;/,
    `sget-object v5, ${apiUA}
    iput-object v5, p0, Lcom/xx/blbl/network/NetworkManager;->currentUA:Ljava/lang/String;
    sget-object v4, Lcom/xx/blbl/AppController;->a:Lcom/xx/blbl/a;`)
 .replace(/\.method public final refreshUA\(\)V[^]*?\.end method/,
    `.method public final refreshUA()V
    .locals 1
    sget-object v0, ${apiUA}
    iput-object v0, p0, Lcom/xx/blbl/network/NetworkManager;->currentUA:Ljava/lang/String;
    return-void
.end method`));
const mobileUA = (s:string) => s.replace(/const-string ([vp]\d+), "Mozilla[^"\n]+"/g,`sget-object $1, ${apiUA}`);
await edit(net+"chat/WebSocketEcho.smali",mobileUA);
await edit("smali/com/xx/blbl/ui/fragment/u.smali",s=>{
  const vod = /(\.method public final X\(\)Lcom\/google\/android\/gms\/internal\/measurement\/F1;\s+\.locals 5\s+)[^]*?(?=new-instance v1, Lcom\/google\/android\/gms\/internal\/measurement\/F1;)/;
  if (!vod.test(s)) throw Error("Missing DASH data source factory");
  return mobileUA(s.replace(vod,`$1invoke-static {}, Ltv/piliplus/Api;->playerHeaders()Ljava/util/HashMap;
    move-result-object v0
    `));
});
const cookies = await Bun.file("cookies.smali").text();
await edit(net+"NetworkManager$HttpCacheInterceptor.smali",s=>s.replace(
  "    invoke-virtual {p1, v0}, Lr6/f;->b(LO6/b;)Lokhttp3/E;",cookies+"$&"));
await Bun.write("work/res/values-en/app_name.xml",'<resources><string name="app_name">PiliPlus-TV</string></resources>\n');
for (const name of ["ic_launcher","ic_launcher_round"]) {
  await edit("res/mipmap-anydpi-v26/"+name+".xml",s=>s
    .replace("@drawable/bbll_background","@color/pili_icon_background")
    .replace("@drawable/bbll_title","@drawable/pili_foreground"));
}
await Bun.write("work/res/values/pili_icon.xml",'<resources><color name="pili_icon_background">#F6F6F6</color></resources>\n');
await system(edit);
await player(edit);
import {appearance,finishUi} from "./appearance";
await appearance(edit);
await finishUi(edit);
import {loadingUi,footer,requests,feedSelection} from "./loading";
await loadingUi(edit);
await footer(edit);
await requests(edit);
await feedSelection(edit);
import {resumePlayback} from "./resume";
await resumePlayback(edit);
