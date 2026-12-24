const ns='xmlns:android="http://schemas.android.com/apk/res/android"';
const res="work/res/";
const palettes:Record<string,string[]>={
  // Focus outline, focused fill, panel edge, primary action
  ClassicsTheme:["#FF96B8","#54233B","#91536C","#FF87A9"],
  DarkTheme:["#D4B1FF","#52396C","#71588E","#CFA4FF"],
  WhiteTheme:["#D4B1FF","#52396C","#71588E","#CFA4FF"],
  PinkTheme:["#FFB5DF","#703759","#935475","#FFACD4"],
  BlueTheme:["#99C9FF","#274F7A","#4D719E","#94C1FF"],
  PurpleTheme:["#E4B0FF","#59326B","#875999","#DEA1FF"],
  RedTheme:["#FF989E","#712D3D","#974859","#FF9496"],
};
export async function appearance(edit:(path:string,fn:(s:string)=>string)=>Promise<void>){
  const attrs=["piliAccent","piliFill","piliEdge","piliAction"];
  await Bun.write(res+"values/pili_attrs.xml",'<resources>'+attrs.map(name=>`<attr name="${name}" format="color"/>`).join("")+'</resources>');
  await edit("res/values/styles.xml",s=>{
    for(const [theme,colors] of Object.entries(palettes)){
      const items=attrs.map((name,i)=>`<item name="${name}">${colors[i]}</item>`).join("\n");
      s=s.replace(new RegExp('(<style name="'+theme+'" parent="[^"]+")\\s*(/?)>'),(_,tag,empty)=>
        tag+">\n"+items+"\n"+(empty?"</style>":""));
    }
    return s.replace('<style name="ClassicsTheme" parent="@style/Theme.Blbl">',`$&
        <item name="android:textColorPrimary">#FFF9FC</item>
        <item name="android:textColorSecondary">#F2DFE9</item>`);
  });
  for(const page of ["home","me","search","search_new","category"]) {
    await edit("res/layout/fragment_"+page+".xml",s=>s.replaceAll('app:tabSelectedTextColor=',
      'app:tabTextColor="?android:textColorSecondary" app:tabSelectedTextColor='));
  }
  await edit("res/values/colors.xml",s=>{
    for(const [name,value] of Object.entries({
      highlightClassic:"#B32E50",tab_highlightClassic:"#FF90B0",buttonBackgroundClassic:"#952F51",
      divideColorClassic:"#8AC7A7BA",subBackgroundColorClassic:"#D22B192A",
      thirdBackgroundColorClassic:"#B23A2236",fourthBackgroundColorClassic:"#804D3046",
    })) s=s.replace(new RegExp('(<color name="'+name+'">)[^<]+'),"$1"+value);
    return s;
  });
  await Bun.write(res+"drawable/pili_shade.xml",`<shape ${ns}><gradient android:angle="90"
    android:startColor="#C1160D1D" android:centerColor="#77200C20" android:endColor="#45120919"/></shape>`);
  await edit("res/layout/activity_main.xml",s=>s.replace('android:background="@mipmap/background_image"',
    'android:background="@mipmap/background_image" android:scaleType="fitXY" android:src="@drawable/pili_shade"'));
  await Bun.write(res+"drawable/pili_triple.xml",`<selector ${ns}>
    <item android:state_focused="true"><shape><solid android:color="#FFFBFC"/><corners android:radius="@dimen/px50"/>
      <stroke android:width="@dimen/px5" android:color="?attr/piliAccent"/></shape></item>
    <item><shape><solid android:color="?attr/piliAction"/><corners android:radius="@dimen/px50"/></shape></item>
  </selector>`);
  const actions=[["like","like","like"],["coin","coin","give_coin"],["collection","favorite","collection"]];
  await edit("res/layout/dialog_action.xml",()=>`<LinearLayout ${ns} xmlns:app="http://schemas.android.com/apk/res-auto"
    android:background="@drawable/pili_surface" android:orientation="vertical" android:padding="@dimen/px32"
    android:layout_width="wrap_content" android:layout_height="wrap_content">
    <LinearLayout android:layout_width="@dimen/px720" android:layout_height="wrap_content" android:orientation="horizontal">
    ${actions.map(([name,icon,label])=>`<androidx.appcompat.widget.LinearLayoutCompat
        android:id="@id/button_${name}" android:gravity="center" android:orientation="vertical"
        android:layout_width="0dp" android:layout_weight="1" android:layout_height="@dimen/px180"
        android:layout_margin="@dimen/px8" android:background="@drawable/pili_row"
        android:focusable="true" android:clickable="true" android:stateListAnimator="@animator/pili_move"
        android:nextFocusDown="@id/button_triple">
        <androidx.appcompat.widget.AppCompatImageView android:id="@id/icon_${name}"
            android:layout_width="@dimen/px64" android:layout_height="@dimen/px64"
            app:srcCompat="@drawable/icon_${icon}" app:tint="#FFF7FA"/>
        <androidx.appcompat.widget.AppCompatTextView android:id="@id/text_${name}"
            android:layout_width="wrap_content" android:layout_height="wrap_content"
            android:layout_marginTop="@dimen/px14" android:textSize="@dimen/px32"
            android:textColor="#FFF7FA" android:text="@string/${label}"/>
    </androidx.appcompat.widget.LinearLayoutCompat>`).join("\n")}
    </LinearLayout>
    <androidx.appcompat.widget.AppCompatTextView android:id="@id/button_triple"
        android:layout_width="match_parent" android:layout_height="@dimen/px100"
        android:layout_margin="@dimen/px8" android:layout_marginTop="@dimen/px20"
        android:focusable="true" android:clickable="true" android:gravity="center"
        android:textSize="@dimen/px36" android:textStyle="bold" android:textColor="#221424"
        android:text="@string/triple_action" android:background="@drawable/pili_triple"
        android:stateListAnimator="@animator/pili_move"/>
  </LinearLayout>`);
}

// Draw on one grid so small TV controls have consistent optical weight.
const icons: Record<string,string>={
  icon_search:"M17 10A7 7 0 1 1 3 10A7 7 0 1 1 17 10M15 15L21 21",
  icon_home:"M3 10L12 3L21 10V20Q21 21 20 21H15V14H9V21H4Q3 21 3 20Z",
  tab_recommend:"M4 3H9Q10 3 10 4V9Q10 10 9 10H4Q3 10 3 9V4Q3 3 4 3ZM15 3H20Q21 3 21 4V9Q21 10 20 10H15Q14 10 14 9V4Q14 3 15 3ZM4 14H9Q10 14 10 15V20Q10 21 9 21H4Q3 21 3 20V15Q3 14 4 14ZM17.5 14V21M14 17.5H21",
  tab_dynamic:"M3 6Q14 4 20 14M3 11Q10 10 15 18M3 17A2 2 0 1 1 7 17A2 2 0 1 1 3 17",
  tab_live:"M4 6H14Q16 6 16 8V16Q16 18 14 18H4Q2 18 2 16V8Q2 6 4 6ZM16 10L22 7V17L16 14",
  tab_me:"M16 8A4 4 0 1 1 8 8A4 4 0 1 1 16 8M4 21C4 12 20 12 20 21Z",
  icon_list:"M3 5H4M3 12H4M3 19H4M9 5H21M9 12H21M9 19H21",
  icon_close:"M5 5L19 19M19 5L5 19",
  arrow_down:"M3 8L12 17L21 8",
  player_icon_setting:"M2 5H6M10 5H22M2 12H14M18 12H22M2 19H6M10 19H22M10 5A2 2 0 1 1 6 5A2 2 0 1 1 10 5M18 12A2 2 0 1 1 14 12A2 2 0 1 1 18 12M10 19A2 2 0 1 1 6 19A2 2 0 1 1 10 19",
  icon_setting:"M10 2H14L15 5L17 6L20 5L22 9L20 11V13L22 15L20 19L17 18L15 19L14 22H10L9 19L7 18L4 19L2 15L4 13V11L2 9L4 5L7 6L9 5ZM15.5 12A3.5 3.5 0 1 1 8.5 12A3.5 3.5 0 1 1 15.5 12",
};
icons.icon_user=icons.tab_me;
export async function finishUi(edit:(path:string,fn:(s:string)=>string)=>Promise<void>){
  for(const [name,path] of Object.entries(icons)){
    await edit("res/drawable/"+name+".xml",()=>`<vector ${ns} android:width="24dp" android:height="24dp" android:viewportWidth="24" android:viewportHeight="24">
      <path android:strokeColor="#FFFFFF" android:strokeWidth="2" android:strokeLineJoin="round" android:strokeLineCap="round" android:pathData="${path}"/>
    </vector>`);
  }
  // TabLayout draws the indicator itself; keep the TV focus on its child.
  await edit("smali/h3.1/j.smali",s=>s.replace(
    "invoke-virtual {p0, p1}, Landroid/view/View;->setBackground(Landroid/graphics/drawable/Drawable;)V",
    "invoke-static {p0}, Ltv/piliplus/Motion;->tab(Landroid/view/View;)V"));
  await edit("res/drawable/list_background.xml",s=>s.replaceAll("<shape>",'<shape><corners android:radius="@dimen/px22"/>'));
  for(const page of ["fragment_base","fragment_all_series","fragment_sign_in","cell_series_filter","fragment_search","fragment_search_new"]) {
    await edit("res/layout/"+page+".xml",s=>s
      .replace(/android:background="\?selectableItemBackground(?:Borderless)?"/g,'android:background="@drawable/pili_tab"')
      .replace(/(android:id="@id\/(?:button_order|edit_text)" android:background=")[^"]+"/g,'$1@drawable/pili_tab"'));
  }
  await Bun.write(res+"drawable/pili_tab.xml",`<selector ${ns}>
    <item android:state_focused="true"><shape><corners android:radius="@dimen/px22"/><solid android:color="?colorControlHighlight"/></shape></item>
    <item android:state_pressed="true"><shape><corners android:radius="@dimen/px22"/><solid android:color="?colorControlHighlight"/></shape></item>
    <item android:drawable="@android:color/transparent"/>
  </selector>`);
  // Use the system medium face instead of synthesizing bold CJK strokes.
  const medium='android:fontFamily="sans-serif-medium" android:textStyle="normal"';
  for await(const file of new Bun.Glob("*.xml").scan(res+"layout")){
    if(!/^(cell_|fragment_|dialog_|my_player_|view_tab_)/.test(file)) continue;
    const path="res/layout/"+file;
    const source=await Bun.file("work/"+path).text();
    if(!source.includes('android:textStyle="bold"')&&!source.includes("app:tabBackground=")) continue;
    await edit(path,s=>s.replaceAll('android:textStyle="bold"',medium)
      .replaceAll('app:tabRippleColor="?colorControlHighlight"','app:tabRippleColor="@android:color/transparent"'));
  }
  await edit("res/values/styles.xml",s=>s.replace(/(<style name="TopPageTabText"[^]*?)<item name="android:textStyle">bold<\/item>/,
    '$1<item name="android:fontFamily">sans-serif-medium</item><item name="android:textStyle">normal</item>'));
}
