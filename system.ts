// BBLL 1.5.2 / apktool 3.0.2. Match only the exact instruction blocks we replace.
const ui = "smali/com/xx/blbl/ui/";
const app = "Lcom/xx/blbl/";
const tv = "Ltv/piliplus/Tv;";
const context = "Landroid/content/Context;";
const view = "Landroid/view/View;";
const string = "Ljava/lang/String;";
function block(s:string,start:string,end:string,replacement="") {
  const i=s.indexOf(start), j=s.indexOf(end,i+start.length);
  if(i<0||j<0) throw Error("No patch boundary: "+start+" … "+end);
  return s.slice(0,i)+replacement+s.slice(j);
}
function stub(s:string,method:string,body="    .locals 0\n    return-void\n") {
  return block(s,method+"\n",".end method",method+"\n"+body);
}
type Edit=(path:string,fn:(src:string)=>string)=>Promise<void>;
export async function system(edit:Edit) {
  await edit("smali/x.1/c.smali",s=>s.replace(".method public final dispatchKeyEvent(Landroid/view/KeyEvent;)Z\n    .locals 2",`$&
    invoke-static {p0,p1}, Ltv/piliplus/Motion;->upKey(Landroid/app/Activity;Landroid/view/KeyEvent;)Z
    move-result v0
    if-eqz v0,:normal_dispatch
    return v0
    :normal_dispatch`));
  const base = app+"ui/fragment/b;";
  await edit(ui+"fragment/main/home/m.smali",s=>s
    .replace("# instance fields",".implements Ljava/lang/Runnable;\n\n# instance fields")
    .replace(`invoke-super {p0, p1}, ${base}->i0(Landroid/view/View;)V`,`$&
    iget-object p1,p0,${base}->G0:Landroidx/recyclerview/widget/RecyclerView;
    invoke-static {p1,p0}, Ltv/piliplus/Motion;->recommendations(Landroid/view/ViewGroup;Ljava/lang/Runnable;)V`)+`
.method public run()V
    .locals 2
    iget-object v0,p0,${base}->G0:Landroidx/recyclerview/widget/RecyclerView;
    const/4 v1,0x0
    invoke-virtual {v0,v1}, Landroidx/recyclerview/widget/RecyclerView;->e0(I)V
    invoke-virtual {p0}, ${base}->m0()V
    return-void
.end method
`);
  await edit("smali/C3/a.smali",s=>s.replace(/const\/4 v0, 0x1(?=\s+\.line 8\s+const-string v1, "theme")/,"const/4 v0, 0x3"));
  await edit("AndroidManifest.xml",s=>{
    s=block(s,'        <service android:directBootAware="true" android:exported="false" android:name="com.google.firebase.', '        <uses-library android:name="androidx.window.extensions"');
    s=block(s,'        <service android:exported="false" android:name="com.google.android.datatransport.',"    </application>");
    return s.replace(/^.*(?:AD_ID|ACCESS_ADSERVICES|BIND_GET_INSTALL_REFERRER_SERVICE|REQUEST_INSTALL_PACKAGES|DOWNLOAD_WITHOUT_NOTIFICATION|android.ext.adservices).*\n/gm,"");
  });
  await edit("res/values/strings.xml",s=>s
    .replace(/<string name="about_desc">[^]*?<\/string>/,'<string name="about_desc">PiliPlus-TV 是基于 BBLL 的第三方哔哩哔哩电视客户端。\\n\\n项目主页：https://github.com/Utolaris/PiliPlus-TV</string>')
    .replace('name="device_info">设备信息','name="device_info">直播设置')
    .replace('name="check_version">检查更新','name="check_version">项目主页')
    .replace(/(<string name="user_agree(?:_title)?">).*?<\/string>/g,'$1</string>'));
  await edit("smali/android/support/v4/media/session/b.smali",s=>s.replace(
    "    invoke-interface {p0, p1, p2}, Landroid/content/SharedPreferences;->getInt",
    `    invoke-static {p1,p2}, ${tv}->defaultValue(${string}I)I
    move-result p2
$&`));
  await edit("smali/com/bumptech/glide/c.smali",s=>stub(stub(s,
    ".method public static g(Ljava/lang/String;Ljava/lang/String;)V"),".method public static s(II)V"));
  await edit(ui+"j.smali",s=>stub(s,".method public final E()V",`    .locals 1
    const/4 v0, 0x1
    iput-boolean v0, p0, Landroidx/fragment/app/x;->Z:Z
    return-void
`));
  await edit(ui+"m.smali",s=>{
    s=block(s,"    iput-boolean v0, p1, Lc5/d;->a:Z","    :goto_1\n","    iput-boolean v0, p1, Lc5/d;->a:Z\n");
    return block(s,"    :goto_2\n","    :cond_d\n");
  });
  // Keep the tab pages at their original width even when the rail is invisible.
  // Detail fragments get an independent full-screen host in the same back stack.
  const detailId="0x7f0a031f";
  await edit("res/values/public.xml",s=>s.replace("</resources>",`    <public type="id" name="detail_host" id="${detailId}" />
</resources>`));
  await edit("res/values/ids.xml",s=>s.replace("</resources>",'    <id name="detail_host" />\n</resources>'));
  await edit("res/layout/activity_main.xml",s=>s.replace("    <TextView ",`    <FrameLayout android:id="@id/detail_host" android:layout_width="match_parent" android:layout_height="match_parent" />
    <TextView `));
  await edit(ui+"MainActivity.smali",s=>{
    s=block(s,"    invoke-static {}, Lcom/microsoft/appcenter/distribute/Distribute;->getInstance()", "    :try_start_2\n");
    s=block(s,'    const-string p1, "userAgree"', '    :cond_23\n');
    s=block(s,"    :goto_f\n    :try_start_3", "    :cond_24\n");
    for(let i=0;i<2;i++) s=block(s,"    invoke-static {}, Lcom/microsoft/appcenter/analytics/Analytics;->getInstance()",".end method","    return-void\n");
    // Preserve tab indices for the event bus. Instantiate live only on first use.
    s=block(s,'    const-string v6, "tab3"','    :goto_5\n',`    const-string v6, "tab3"
    invoke-virtual {v5, v6}, Landroidx/fragment/app/Q;->F(Ljava/lang/String;)Landroidx/fragment/app/x;
    move-result-object v5
    invoke-virtual {v8,v5}, Ljava/util/ArrayList;->add(Ljava/lang/Object;)Z
`);
    s=s.replace(/(\.method public final t\(I\)V\s+\.locals 6)/,`$1
    const/4 v0, 0x3
    if-ne p1,v0,:tab_ready
    invoke-static {p0}, ${tv}->live(${context})Z
    move-result v0
    if-nez v0,:live_allowed
    return-void
    :live_allowed
    iget-object v0,p0,${app}ui/MainActivity;->U:Ljava/util/ArrayList;
    invoke-virtual {v0,p1}, Ljava/util/ArrayList;->get(I)Ljava/lang/Object;
    move-result-object v1
    if-nez v1,:tab_ready
    new-instance v1,${app}ui/fragment/main/o;
    invoke-direct {v1}, ${app}ui/fragment/main/o;-><init>()V
    invoke-virtual {v0,p1,v1}, Ljava/util/ArrayList;->set(ILjava/lang/Object;)Ljava/lang/Object;
    :tab_ready`);
    s=block(s,".method public final u(Z)V",".end method",`.method public final u(Z)V
    .locals 2
    const/4 v0,0x4
    if-eqz p1,:apply
    iget v0,p0,${app}ui/MainActivity;->V:I
    const/4 v1,0x3
    if-ne v0,v1,:show
    invoke-static {p0}, ${tv}->restoreHome(Landroid/app/Activity;)V
    :show
    const/4 v0,0x0
    :apply
    iget-object v1,p0,${app}ui/MainActivity;->S:Lcom/xx/blbl/ui/view/TabBarView;
    invoke-virtual {v1,v0}, Landroid/view/View;->setVisibility(I)V
    iget-object v1,p0,${app}ui/MainActivity;->T:Landroid/view/View;
    invoke-virtual {v1,v0}, Landroid/view/View;->setVisibility(I)V
    return-void
`);
    return block(s,"    const/16 v0, 0x1003","    const/4 v2, 0x1\n",`    const v0, ${detailId}
`);
  });
  await edit(ui+"view/TabBarView.smali",s=>s.replace(/(const v5, 0x7f0a0084[^]*?check-cast v5, Landroidx\/appcompat\/widget\/AppCompatImageView;)/,
    `$1\n    invoke-static {v5}, ${tv}->syncTab(${view})V`));
  const getApp=`sget-object v0, ${app}AppController;->a:${app}a;
    invoke-virtual {v0}, ${app}a;->a()${app}AppController;
    move-result-object v0`;
  await edit("smali/com/xx/blbl/network/NetworkManager.smali",s=>s.replace(
    /(\.method public final getLive\w+\([^]*?\.end annotation[\s.0-9line]*const-string v0, "callback"\s+(?:\.line \d+\s+)*invoke-static \{(p\d+), v0\}, Lkotlin\/jvm\/internal\/f;->e\(Ljava\/lang\/Object;Ljava\/lang\/String;\)V)/g,
    `$1
    ${getApp}
    invoke-static {v0}, ${tv}->live(${context})Z
    move-result v0
    if-nez v0,:live_enabled
    new-instance v0,Ljava/io/IOException;
    const-string v1,"请先在设置中开启直播"
    invoke-direct {v0,v1}, Ljava/io/IOException;-><init>(Ljava/lang/String;)V
    invoke-interface {$2,v0}, Lcom/xx/blbl/network/NetResultCallback;->onFailure(Ljava/lang/Throwable;)V
    return-void
    :live_enabled`));
  await edit("smali/e5.1/j.smali",s=>s.replace("    invoke-virtual {p2}, Lcom/xx/blbl/model/search/SearchAllCountWrapper;->getLive_room",`    ${getApp}
    invoke-static {v0}, ${tv}->live(${context})Z
    move-result v0
    if-eqz v0, :cond_3
$&`));
  await edit(ui+"fragment/d.smali",s=>block(s,
    "    iget-object v1, v1, Lcom/xx/blbl/ui/fragment/k;->U0:Ljava/util/ArrayList;",
    "    iget-object v2, v1, Lcom/xx/blbl/ui/j;->D0:",`    iget-object v2,v1,${app}ui/fragment/k;->U0:Ljava/util/ArrayList;
    invoke-virtual {v2}, Ljava/util/ArrayList;->clear()V
    iget-object v3,v0,${app}ui/fragment/d;->$view:${view}
    invoke-virtual {v3}, ${view}->getContext()${context}
    move-result-object v3
    invoke-static {v3}, ${tv}->status(${context})${string}
    move-result-object v3
    const-string v4, "显示直播入口"
    new-instance v5,${app}model/SettingModel;
    invoke-direct {v5,v4,v3}, ${app}model/SettingModel;-><init>(${string}${string})V
    invoke-virtual {v2,v5}, Ljava/util/ArrayList;->add(Ljava/lang/Object;)Z
    iget-object v3,v1,${app}ui/fragment/k;->S0:Ljava/util/List;
    new-instance v2,Ljava/util/ArrayList;
    invoke-direct {v2,v3}, Ljava/util/ArrayList;-><init>(Ljava/util/Collection;)V
    iput-object v2,v1,${app}ui/fragment/k;->S0:Ljava/util/List;
    iget-object v3,v0,${app}ui/fragment/d;->$view:${view}
    invoke-virtual {v3}, ${view}->getContext()${context}
    move-result-object v3
    invoke-static {v3}, ${tv}->exitStatus(${context})${string}
    move-result-object v3
    const-string v4, "退出视频需按两次返回键"
    new-instance v5,${app}model/SettingModel;
    invoke-direct {v5,v4,v3}, ${app}model/SettingModel;-><init>(${string}${string})V
    invoke-virtual {v2,v5}, Ljava/util/ArrayList;->add(Ljava/lang/Object;)Z
`));
  await edit(ui+"fragment/k.smali",s=>s.replace(/    iget-object p1, p0, Lcom\/xx\/blbl\/ui\/fragment\/k;->H0:Ljava\/lang\/Object;[^]*?->getZoneInfo\(Lcom\/xx\/blbl\/network\/NetResultCallback;\)V/,""));
  await edit(ui+"fragment/e.smali",s=>{
    s=block(s,"    :pswitch_11\n","    :pswitch_data_0\n",`    :pswitch_11
    move-object/from16 v1,p1
    if-eqz v1,:live_done
    const/4 v4,0x0
    invoke-static {v1}, ${tv}->toggle(${view})${string}
    move-result-object v1
    iget-object v2,v0,${app}ui/fragment/e;->b:${app}ui/fragment/k;
    iget-object v3,v2,${app}ui/fragment/k;->U0:Ljava/util/ArrayList;
    goto :status_ready
    :toggle_exit
    move v4,v1
    invoke-static/range {p1 .. p1}, ${tv}->toggleExit(${view})${string}
    move-result-object v1
    iget-object v3,v2,${app}ui/fragment/k;->S0:Ljava/util/List;
    :status_ready
    invoke-interface {v3,v4}, Ljava/util/List;->get(I)Ljava/lang/Object;
    move-result-object v3
    check-cast v3,${app}model/SettingModel;
    invoke-virtual {v3,v1}, ${app}model/SettingModel;->setInfo(${string})V
    iget-object v2,v2,${app}ui/fragment/k;->P0:Le5/j;
    if-eqz v2,:live_done
    invoke-virtual {v2,v4}, Landroidx/recyclerview/widget/E;->notifyItemChanged(I)V
    :live_done
    return-void
`);
    s=s.replace("        :pswitch_0\n    .end packed-switch","        :pswitch_0\n        :toggle_exit\n    .end packed-switch");
    return stub(s,".method public onResponse(Ljava/lang/Object;)V");
  });
  await edit(ui+"fragment/i.smali",s=>block(s,
    "    invoke-static {}, Lcom/microsoft/appcenter/distribute/Distribute;->getInstance()", "    goto :goto_1\n",`    invoke-static/range {p1 .. p1}, ${tv}->project(${view})V\n`));
  const net = "smali/com/xx/blbl/network/";
  for (const name of ["ApiService","NetworkManager"]) {
    await edit(net+name+".smali",s=>s.replace(/^\.method public (?:abstract|final) getZoneInfo\([^]*?\.end method/m,""));
  }
  const callback = Bun.file("work/"+net+"NetworkManager$getZoneInfo$1.smali");
  if (await callback.exists()) await callback.delete();
}
