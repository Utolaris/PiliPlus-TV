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
    <item android:state_focused="true">${shape("?attr/piliFill",radius,"?attr/piliAccent")}</item>
    <item android:state_pressed="true">${shape("?attr/piliFill",radius)}</item>
    <item>${shape(normal,radius)}</item>
</selector>`;

export async function player(edit:(path:string,fn:(s:string)=>string)=>Promise<void>){
  for(const [name,xml] of Object.entries({
    pili_thumb:shape("#101620",12),
    pili_row:selector(22,"#FF212632"),
    pili_button:selector(50,"#16000000"),
    pili_surface:shape("#FA151923",38,"?attr/piliEdge"),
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
  await edit(ui+"fragment/u.smali",s=>s
    // Opening or dismissing any of the three episode lists must not change play state.
    .replace(/\.method public static final V\([^]*?\.end method/,body=>{
      const pause=/    invoke-virtual \{v\d+\}, LC1\/a;->k\(\)V/g;
      const resume=/    new-instance v1, Lcom\/xx\/blbl\/ui\/fragment\/n;[^]*?->setOnDismissListener\(Landroid\/content\/DialogInterface\$OnDismissListener;\)V/g;
      if(body.match(pause)?.length!==3 || body.match(resume)?.length!==3) throw Error("Episode playback hooks changed");
      return body.replace(pause,"").replace(resume,"");
    })
    .replace(/\.method public final b0\(\)Z[^]*?\.end method/,body=>body.replace("    :cond_5\n",`    :cond_5
    invoke-virtual {p0}, Landroidx/fragment/app/x;->j()Landroid/content/Context;
    move-result-object v0
    if-eqz v0, :cond_7
    invoke-static {v0}, Ltv/piliplus/Tv;->confirmExit(Landroid/content/Context;)Z
    move-result v0
    if-eqz v0, :cond_7
`))
    .replace(/(invoke-virtual \{(v\d+), (v\d+)\}, Landroidx\/appcompat\/app\/B;->setContentView\(Landroid\/view\/View;\)V)/g,`$1
    invoke-static {$2,$3}, ${motion}->episodes(Landroid/app/Dialog;Landroid/view/View;)V`)
    .replace(/(invoke-direct \{(v\d+), v\d+\}, Le5\/c;-><init>\(I\)V)/g,`$1
    iget-object v10,v1,Lo5/e;->b:Lcom/xx/blbl/model/video/VideoModel;
    iput-object v10,$2,Le5/c;->video:Lcom/xx/blbl/model/video/VideoModel;`)
    .replace(/(invoke-direct \{v\d+, v10\}, Landroidx\/recyclerview\/widget\/GridLayoutManager;-><init>\(I\)V)/g,"const/4 v10, 0x1\n    $1"));
  const cover=await Bun.file("cover.smali").text();
  await edit("smali/e5.1/c.smali",s=>s
    .replace("# instance fields","# instance fields\n.field public video:Lcom/xx/blbl/model/video/VideoModel;")
    .replace(/(check-cast (v[04]), Lcom\/xx\/blbl\/model\/(?:series\/UgcEpisodeModel|video\/VideoPvModel|episode\/EpisodeModel);)/g,
      "$1\n    invoke-direct {p0,p1,$2}, Le5/c;->bindCover(Lv5/a;Ljava/lang/Object;)V")+cover);
  // A hidden controller may have no focused child after touch navigation.
  await edit(ui+"MainActivity.smali",s=>s.replace("    if-ne p1, v0, :cond_0\n\n    .line 12\n    .line 13\n    invoke-static {}, LG6/d;->b()LG6/d;",`    if-ne p1, v0, :cond_0
    const v0,0x7f0a0215
    invoke-virtual {p0,v0}, Landroid/app/Activity;->findViewById(I)Landroid/view/View;
    move-result-object v0
    if-eqz v0,:normal
    invoke-virtual {v0}, Landroid/view/View;->isShown()Z
    move-result v1
    if-eqz v1,:normal
    invoke-virtual {v0,p2}, Landroid/view/View;->dispatchKeyEvent(Landroid/view/KeyEvent;)Z
    move-result v0
    return v0
    :normal
    invoke-static {}, LG6/d;->b()LG6/d;`));
  await edit(views+"MyPlayerView.smali",s=>s.replace(
    "invoke-virtual {p0, v3}, Lcom/xx/blbl/ui/view/exoplayer/MyPlayerView;->showHideSettingView(Z)V",
    `invoke-virtual {p1}, Landroid/view/KeyEvent;->getRepeatCount()I
    move-result v0
    if-nez v0,:menu_consumed
    const v0,0x7f0a0072
    invoke-virtual {p0,v0}, Landroid/view/View;->findViewById(I)Landroid/view/View;
    move-result-object v0
    if-eqz v0,:settings_only
    invoke-virtual {v0}, Landroid/view/View;->getVisibility()I
    move-result v2
    if-nez v2,:settings_only
    invoke-virtual {p0}, Lcom/xx/blbl/ui/view/exoplayer/MyPlayerView;->hideController()V
    invoke-virtual {v0}, Landroid/view/View;->performClick()Z
    goto :menu_consumed
    :settings_only
    $&
    :menu_consumed`));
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
  // Keep persistent selection in icons only. Never crossfade the outgoing fill.
  for (const name of ["cell_background","tab_round_background","list_background","button_common","button_common_2"]) {
    await edit("res/drawable/"+name+".xml",s=>s
      .replace('android:exitFadeDuration="@android:integer/config_shortAnimTime"', 'android:enterFadeDuration="100"')
      .replace(/<item android:state_selected="true">[^]*?<\/item>/,""));
  }
  await Bun.write(res+"animator/pili_move.xml",`<selector ${ns}>
    <item android:state_focused="true"><set>
      <objectAnimator android:propertyName="scaleX" android:valueTo="1.025" android:duration="155" android:valueType="floatType"/>
      <objectAnimator android:propertyName="scaleY" android:valueTo="1.045" android:duration="155" android:valueType="floatType"/>
    </set></item>
    <item><set>
      <objectAnimator android:propertyName="scaleX" android:valueTo="1" android:duration="95" android:valueType="floatType"/>
      <objectAnimator android:propertyName="scaleY" android:valueTo="1" android:duration="95" android:valueType="floatType"/>
    </set></item>
  </selector>`);
  // RecyclerView scrolls to the unscaled row bounds. Keep the vertical
  // edges inside those bounds even when focus lands on the last visible row.
  await Bun.write(res+"animator/pili_scroll_focus.xml",`<selector ${ns}>
    <item android:state_focused="true"><objectAnimator android:propertyName="scaleX" android:valueTo="1.025" android:duration="155" android:valueType="floatType"/></item>
    <item><objectAnimator android:propertyName="scaleX" android:valueTo="1" android:duration="95" android:valueType="floatType"/></item>
  </selector>`);
  await layout("view_tab_bar",s=>s.replaceAll('android:focusable="true"', 'android:focusable="true" android:stateListAnimator="@animator/pili_focus"'));
  for(const name of ["fragment_settings","cell_setting"]) {
    await layout(name,s=>s.replace('?selectableItemBackground','@drawable/cell_background')
      .replaceAll('android:focusable="true"', 'android:focusable="true" android:stateListAnimator="@animator/pili_move"'));
  }
  await layout("my_player_control_view",s=>s
    // Reserve space for the 1.075x focus ring, including the first button's left edge.
    .replace('android:id="@id/view_bottom_controller"', 'android:id="@id/view_bottom_controller" android:paddingTop="@dimen/px8" android:paddingBottom="@dimen/px8" android:paddingStart="@dimen/px8" android:clipToPadding="false"')
    .replace('android:id="@id/loading_progress_bar" android:layout_width="wrap_content" android:layout_height="wrap_content"',
      'android:id="@id/loading_progress_bar" android:indeterminateDrawable="@drawable/pili_buffer" android:indeterminateTint="@null" android:layout_width="@dimen/px52" android:layout_height="@dimen/px52"')
    .replace('@drawable/focus_background','@drawable/pili_scrim')
    .replace('android:id="@id/exo_bottom_bar"','android:id="@id/exo_bottom_bar" android:paddingTop="@dimen/px115"')
    .replaceAll('android:background="@drawable/cell_background"', 'android:stateListAnimator="@animator/pili_focus" android:background="@drawable/pili_button" android:layout_marginEnd="@dimen/px8"')
    .replaceAll('@dimen/px100"', '@dimen/px90"')
    .replace('@color/textColor','#DDE4F0')
    .replace('app:scrubber_dragged_size="@dimen/px40"', 'app:played_color="?attr/piliAccent" app:scrubber_color="?attr/piliAccent" app:unplayed_color="#50FFFFFF" app:buffered_color="#98FFFFFF" app:bar_height="@dimen/px7" app:scrubber_enabled_size="@dimen/px20" app:scrubber_dragged_size="@dimen/px32"'));
  await layout("fragment_video_player",s=>s
    .replaceAll('@drawable/transparent_black_bg','@drawable/pili_subtitle')
    .replace('@drawable/focus_background','@drawable/pili_scrim')
    .replace('@drawable/cell_background','@drawable/pili_button')
    .replace('<TextClock android:textSize="@dimen/px50"', '<TextClock android:textSize="@dimen/px38"'));
  await layout("my_exo_styled_player_view",s=>s
    .replace(/android:id="@id\/exo_buffering" android:layout_width="wrap_content" android:layout_height="wrap_content"/,
      'android:id="@id/exo_buffering" android:indeterminateDrawable="@drawable/pili_buffer" android:indeterminateTint="@null" android:layout_width="@dimen/px128" android:layout_height="@dimen/px128"')
    .replace('android:id="@id/setting_view"',
    'android:id="@id/setting_view" android:paddingTop="@dimen/px24" android:paddingEnd="@dimen/px24" android:paddingBottom="@dimen/px24"'));
  await layout("cell_player_setting_head",s=>s
    .replace('@dimen/px45','@dimen/px36').replaceAll('@dimen/px40','@dimen/px26')
    .replace('textSize="@dimen/px26"','textSize="@dimen/px44"')
    .replace('?android:textColorPrimary','#F6F8FC').replace('?android:textColorSecondary','#AEC4DF'));
  await layout("cell_player_setting",s=>s
    .replace('?selectableItemBackground','@drawable/pili_row')
    .replace('android:focusable="true"', 'android:focusable="true" android:stateListAnimator="@animator/pili_scroll_focus"')
    .replace('android:paddingTop="@dimen/px20" android:paddingBottom="@dimen/px20"', 'android:layout_marginStart="@dimen/px10" android:layout_marginEnd="@dimen/px10" android:layout_marginTop="@dimen/px6" android:layout_marginBottom="@dimen/px6" android:minHeight="@dimen/px102" android:paddingTop="@dimen/px12" android:paddingBottom="@dimen/px12"')
    .replace('android:orientation="vertical"','android:orientation="horizontal" android:gravity="center_vertical"')
    .replace('android:id="@id/text_view_primary" android:layout_width="wrap_content"', 'android:id="@id/text_view_primary" android:layout_width="0dp" android:layout_weight="1"')
    .replaceAll('?android:textColorPrimary','#F3F6FB')
    .replace('?android:textColorSecondary','?attr/piliAccent')
    .replace('app:srcCompat="@drawable/icon_check" app:tint="#F3F6FB"','app:srcCompat="@drawable/icon_check" app:tint="?attr/piliAccent"')
    .replace('app:srcCompat="@drawable/icon_arrow_right" app:tint="#F3F6FB"','app:srcCompat="@drawable/icon_arrow_right" app:tint="#A0ADC2"')
    .replaceAll('@dimen/px50','@dimen/px43'));
  await layout("dialog_choose_episode",s=>s
    .replace('@drawable/dialog_background','@drawable/pili_surface')
    .replace('beforeDescendants','afterDescendants')
    .replace('android:id="@id/recyclerView"', 'android:id="@id/recyclerView" android:focusable="false"')
    .replaceAll('@dimen/px1000','match_parent')
    .replace('android:id="@id/top_title"', 'android:id="@id/top_title" android:maxLines="1" android:ellipsize="end" android:maxWidth="@dimen/px540"')
    .replace('android:layout_marginEnd="@dimen/px10"', 'android:layout_marginEnd="@dimen/px28"')
    .replaceAll('android:layout_marginTop="@dimen/px15"', 'android:layout_marginTop="@dimen/px24"')
    .replace('@dimen/px615','match_parent')
    .replace('@dimen/px600','0dp')
    .replace('android:paddingBottom="@dimen/px35"', 'android:layout_marginBottom="@dimen/px25" android:paddingStart="@dimen/px24" android:paddingEnd="@dimen/px24" app:layout_constraintBottom_toBottomOf="parent"')
    .replace('@dimen/px30','@dimen/px40').replace('@color/colorAccent','?attr/piliAccent')
    .replace('?selectableItemBackground','@drawable/pili_row'));
  await layout("cell_episode_list",s=>s
    .replace('@drawable/cell_background','@drawable/pili_row')
    .replace('android:focusable="true"', 'android:focusable="true" android:stateListAnimator="@animator/pili_scroll_focus"')
    .replace('android:paddingTop="@dimen/px25" android:paddingBottom="@dimen/px25"', 'android:layout_margin="@dimen/px8" android:minHeight="@dimen/px110" android:paddingTop="@dimen/px12" android:paddingBottom="@dimen/px12"')
    .replace('<androidx.appcompat.widget.AppCompatImageView', '<ImageView android:id="@id/imageView" android:layout_width="@dimen/px220" android:layout_height="@dimen/px124" android:layout_marginStart="@dimen/px14" android:background="@drawable/pili_thumb" android:scaleType="centerCrop" android:clipToOutline="true" /><androidx.appcompat.widget.AppCompatImageView')
    .replace('android:ellipsize="marquee"', 'android:ellipsize="end"')
    .replace('android:singleLine="true"','android:maxLines="2"')
    .replace('app:srcCompat="@drawable/icon_play"', 'app:tint="?attr/piliAccent" app:srcCompat="@drawable/icon_play"'));
  await layout("dialog_video_info",s=>s
    .replace('@dimen/px1200"', '@dimen/px1250"')
    .replace('@dimen/px615"', '@dimen/px650"')
    .replace('android:id="@id/scrollView"', 'android:id="@id/scrollView" app:layout_constrainedHeight="true" app:layout_constraintHeight_max="@dimen/px420"')
    .replaceAll('@dimen/px20"', '@dimen/px28"'));
  await layout("dialog_user_info",s=>s
    .replace('@dimen/px500"', '@dimen/px600" android:minWidth="@dimen/px600"')
    .replace('@dimen/px500"', '0dp"')
    .replace('@dimen/px500"', '@dimen/px520"')
    .replace('android:id="@id/text_follower"', 'android:id="@id/text_follower" android:layout_marginStart="@dimen/px12" android:layout_marginEnd="@dimen/px12"')
    .replace(/android:id="@id\/text_(following|follower|dynamic)"/g,'$& android:paddingTop="@dimen/px10" android:paddingBottom="@dimen/px10"')
    .replace('android:layout_height="@dimen/px470"', 'android:layout_height="0dp" app:layout_constraintBottom_toBottomOf="parent"')
    .replace('android:id="@id/text_name"', 'android:id="@id/text_name" android:paddingStart="@dimen/px24" android:paddingEnd="@dimen/px24" android:maxLines="1" android:ellipsize="end"')
    .replace('android:id="@id/button_view_space"', 'android:id="@id/button_view_space" android:layout_marginStart="@dimen/px40" android:layout_marginBottom="@dimen/px36" app:layout_constraintBottom_toBottomOf="parent"')
    .replace('android:id="@id/button_sign_out"', 'android:id="@id/button_sign_out" android:layout_marginEnd="@dimen/px40" android:layout_marginBottom="@dimen/px36" app:layout_constraintBottom_toBottomOf="parent"')
    .replace('app:layout_constraintStart_toEndOf="@id/button_view_space"', ''));
  // The dialog wraps its content. Keep a bounded scroll viewport and a
  // non-scrolling gutter between the video grid and the rounded outline.
  await Bun.write(res+"values/pili_owner.xml",`<resources>
    <style name="PiliOwnerGrid">
      <item name="colorControlHighlight">?attr/piliFill</item>
    </style>
  </resources>`);
  await layout("dialog_owner_detail",s=>s
    .replace('android:id="@id/text_name"', 'android:id="@id/text_name" android:maxLines="1" android:ellipsize="end" android:maxWidth="@dimen/px940"')
    .replace('android:paddingBottom="@dimen/px50" android:clipToPadding="false" android:layout_width="@dimen/px1400" android:layout_height="@dimen/px800" android:layout_marginTop="@dimen/px7"',
      `android:theme="@style/PiliOwnerGrid" android:layout_width="@dimen/px1344" android:layout_height="@dimen/px760"
        android:layout_marginStart="@dimen/px28" android:layout_marginEnd="@dimen/px28"
        android:layout_marginTop="@dimen/px18" android:layout_marginBottom="@dimen/px28"
        app:layout_constraintBottom_toBottomOf="parent" android:clipToPadding="true"`));
  for(const file of ["dialog_owner_detail","dialog_user_info","dialog_video_info"]) {
    await layout(file,s=>s.replaceAll('@drawable/dialog_background','@drawable/pili_surface')
      .replaceAll('?selectableItemBackground','@drawable/pili_row').replaceAll('@drawable/cell_background','@drawable/pili_row')
      .replaceAll('@color/colorAccent','?attr/piliAccent'));
  }
}
