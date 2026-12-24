const ui="smali/com/xx/blbl/ui/";
const views=ui+"view/exoplayer/";
const motion="Ltv/piliplus/Motion;";
const res="work/res/";
const ns='xmlns:android="http://schemas.android.com/apk/res/android"';
const shape=(color:string,radius:number,line?:string)=>`<shape ${ns}>
    <solid android:color="${color}"/>
    <corners android:radius="@dimen/px${radius}"/>
    ${line ? `<stroke android:width="@dimen/px3" android:color="${line}"/>` : ""}
</shape>`;
const selector=(radius:number,normal:string)=>`<selector ${ns}>
    <item android:state_focused="true">${shape("#254D71",radius,"#8BD3FF")}</item>
    <item android:state_pressed="true">${shape("#386591",radius)}</item>
    <item android:state_selected="true">${shape("#203750",radius,"#3B6388")}</item>
    <item>${shape(normal,radius)}</item>
</selector>`;

export async function player(edit:(path:string,fn:(s:string)=>string)=>Promise<void>){
  for(const [name,xml] of Object.entries({
    pili_row:selector(22,"#FF212632"),
    pili_button:selector(50,"#16000000"),
    pili_surface:shape("#FA151923",38,"#374558"),
    pili_subtitle:shape("#A60A0F18",18),
    pili_scrim:`<shape ${ns}><gradient android:angle="90" android:startColor="#FB070A12" android:centerColor="#C2090E19" android:endColor="#00090E19"/></shape>`,
  })) await Bun.write(res+"drawable/"+name+".xml",xml+"\n");
  await Bun.write(res+"animator/pili_focus.xml",`<selector ${ns}>
    <item android:state_focused="true"><set>
      <objectAnimator android:propertyName="scaleX" android:valueTo="1.075" android:duration="130" android:valueType="floatType"/>
      <objectAnimator android:propertyName="scaleY" android:valueTo="1.075" android:duration="130" android:valueType="floatType"/>
    </set></item>
    <item><set>
      <objectAnimator android:propertyName="scaleX" android:valueTo="1" android:duration="110" android:valueType="floatType"/>
      <objectAnimator android:propertyName="scaleY" android:valueTo="1" android:duration="110" android:valueType="floatType"/>
    </set></item>
  </selector>`);
  await edit(ui+"MainActivity.smali",s=>s
    .replace(/(\.method public final w\(Landroidx\/fragment\/app\/x;Ljava\/lang\/String;\)V\s+\.locals 4)/,`$1
    instance-of v0,p1,Lcom/xx/blbl/ui/fragment/u;
    if-eqz v0,:normal_route
    invoke-static {p0}, ${motion}->begin(Landroid/app/Activity;)V
    :normal_route`)
    .replace("    const/16 v0, 0x1003",`    instance-of v0,p1,Lcom/xx/blbl/ui/fragment/u;
    if-eqz v0,:fade
    const/4 v0,0x0
    goto :transition_ready
    :fade
    const/16 v0,0x1003
    :transition_ready`));
  await edit(ui+"fragment/u.smali",s=>s
    .replace(/(\.method public final D\(\)V\s+\.locals 3)/,`$1
    invoke-static {}, ${motion}->clear()V`)
    .replace(/(invoke-virtual \{v\d+, (v\d+)\}, Landroidx\/appcompat\/app\/B;->setContentView\(Landroid\/view\/View;\)V)/g,`$1
    invoke-static {$2}, ${motion}->episodes(Landroid/view/View;)V`));
  await edit(views+"MyPlayerView$ComponentListener.smali",s=>s.replace(
    /(\.method public onRenderedFirstFrame\(\)V\s+\.locals 2)/,`$1
    invoke-static {}, ${motion}->firstFrame()V`));
  await edit(views+"MyPlayerSettingView.smali",s=>s
    .replace("invoke-virtual {v0, v1}, Landroid/view/View;->setBackgroundColor(I)V",
      `invoke-static {v0}, ${motion}->panel(Landroid/view/View;)V`)
    .replace(/(\.method public final showHide\(Z\)V\s+\.locals 2)/,`$1
    invoke-static {p0,p1}, ${motion}->drawer(Landroid/view/View;Z)V`)
    .replace(/(invoke-virtual \{p0\}, Landroid\/view\/View;->getWidth\(\)I\s+(?:\.line \d+\s+)*move-result v1[\s.0-9line]*int-to-float v1, v1)/,`$1
    const v0,0x3d75c28f
    mul-float/2addr v1,v0
    const/4 v0,0x0`)
    .replace(/invoke-virtual \{v3\}, Lcom\/xx\/blbl\/model\/video\/quality\/VideoQuality;->getCode\(\)I[^]*?(?=invoke-virtual \{v6, v7\}, Lcom\/xx\/blbl\/model\/common\/PlayerSettingModel;->setShowValue)/,
      'const-string v7, ""\n    '));
  await edit("smali/e5.1/g.smali",s=>s.replace(
    /(invoke-virtual \{v4, v[23]\}, Landroid\/view\/View;->setVisibility\(I\)V)/g,
    `$1\n    invoke-static {p1}, ${motion}->mark(Landroid/view/View;)V`));

  const layout=(name:string,fn:(s:string)=>string)=>edit("res/layout/"+name+".xml",fn);
  await layout("my_player_control_view",s=>s
    .replace('@drawable/focus_background','@drawable/pili_scrim')
    .replace('android:id="@id/exo_bottom_bar"','android:id="@id/exo_bottom_bar" android:paddingTop="@dimen/px115"')
    .replaceAll('android:background="@drawable/cell_background"', 'android:stateListAnimator="@animator/pili_focus" android:background="@drawable/pili_button" android:layout_marginEnd="@dimen/px8"')
    .replaceAll('@dimen/px100"', '@dimen/px90"')
    .replace('@color/textColor','#DDE4F0')
    .replace('app:scrubber_dragged_size="@dimen/px40"', 'app:played_color="#82CBFF" app:scrubber_color="#BAE4FF" app:unplayed_color="#50FFFFFF" app:buffered_color="#98FFFFFF" app:bar_height="@dimen/px7" app:scrubber_enabled_size="@dimen/px20" app:scrubber_dragged_size="@dimen/px32"'));
  await layout("fragment_video_player",s=>s
    .replaceAll('@drawable/transparent_black_bg','@drawable/pili_subtitle')
    .replace('@drawable/focus_background','@drawable/pili_scrim')
    .replace('@drawable/cell_background','@drawable/pili_button')
    .replace('<TextClock android:textSize="@dimen/px50"', '<TextClock android:textSize="@dimen/px38"'));
  await layout("my_exo_styled_player_view",s=>s.replace('android:id="@id/setting_view"',
    'android:id="@id/setting_view" android:paddingTop="@dimen/px24" android:paddingEnd="@dimen/px24" android:paddingBottom="@dimen/px24"'));
  await layout("cell_player_setting_head",s=>s
    .replace('@dimen/px45','@dimen/px36').replaceAll('@dimen/px40','@dimen/px26')
    .replace('textSize="@dimen/px26"','textSize="@dimen/px44"')
    .replace('?android:textColorPrimary','#F6F8FC').replace('?android:textColorSecondary','#AEC4DF'));
  await layout("cell_player_setting",s=>s
    .replace('?selectableItemBackground','@drawable/pili_row')
    .replace('android:paddingTop="@dimen/px20" android:paddingBottom="@dimen/px20"', 'android:layout_marginBottom="@dimen/px12" android:minHeight="@dimen/px102" android:paddingTop="@dimen/px12" android:paddingBottom="@dimen/px12"')
    .replace('android:orientation="vertical"','android:orientation="horizontal" android:gravity="center_vertical"')
    .replace('android:id="@id/text_view_primary" android:layout_width="wrap_content"', 'android:id="@id/text_view_primary" android:layout_width="0dp" android:layout_weight="1"')
    .replaceAll('?android:textColorPrimary','#F3F6FB')
    .replace('?android:textColorSecondary','#A8D9FF')
    .replace('app:srcCompat="@drawable/icon_check" app:tint="#F3F6FB"','app:srcCompat="@drawable/icon_check" app:tint="#8BD3FF"')
    .replace('app:srcCompat="@drawable/icon_arrow_right" app:tint="#F3F6FB"','app:srcCompat="@drawable/icon_arrow_right" app:tint="#A0ADC2"')
    .replaceAll('@dimen/px50','@dimen/px43'));
  await layout("dialog_choose_episode",s=>s
    .replace('@drawable/dialog_background','@drawable/pili_surface')
    .replace('beforeDescendants','afterDescendants')
    .replace('android:id="@id/recyclerView"', 'android:id="@id/recyclerView" android:focusable="false"')
    .replaceAll('@dimen/px1000','@dimen/px1320')
    .replace('@dimen/px615','@dimen/px740')
    .replace('@dimen/px600','@dimen/px615')
    .replace('android:paddingBottom="@dimen/px35"', 'android:paddingBottom="@dimen/px25" android:paddingStart="@dimen/px24" android:paddingEnd="@dimen/px24"')
    .replace('@dimen/px30','@dimen/px40').replace('@color/colorAccent','#A1D8FF')
    .replace('?selectableItemBackground','@drawable/pili_row'));
  await layout("cell_episode_list",s=>s
    .replace('@drawable/cell_background','@drawable/pili_row')
    .replace('android:paddingTop="@dimen/px25" android:paddingBottom="@dimen/px25"', 'android:layout_margin="@dimen/px8" android:minHeight="@dimen/px110" android:paddingTop="@dimen/px12" android:paddingBottom="@dimen/px12"')
    .replace('android:ellipsize="marquee"', 'android:ellipsize="end"')
    .replace('android:singleLine="true"','android:maxLines="2"')
    .replace('app:srcCompat="@drawable/icon_play"', 'app:tint="#8BD3FF" app:srcCompat="@drawable/icon_play"'));
  for(const file of ["dialog_action","dialog_owner_detail","dialog_user_info","dialog_video_info"]) {
    await layout(file,s=>s.replaceAll('@drawable/dialog_background','@drawable/pili_surface')
      .replaceAll('?selectableItemBackground','@drawable/pili_row').replaceAll('@drawable/cell_background','@drawable/pili_row')
      .replaceAll('@color/colorAccent','#8BD3FF'));
  }
}
