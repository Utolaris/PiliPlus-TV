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
