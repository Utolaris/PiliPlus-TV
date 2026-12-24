const ui="smali/com/xx/blbl/ui/";
const main=ui+"fragment/main/";
const fragment="Lcom/xx/blbl/ui/fragment/";
const feed=fragment+"main/l;";
const search=fragment+"main/J;";
const adapter="Landroidx/recyclerview/widget/E;";
const list="Ljava/util/List;";
const rv="Landroidx/recyclerview/widget/RecyclerView;";
const rows="Ltv/piliplus/Rows;";
const loading="Ltv/piliplus/Loading;";
const swap=(owner:string,data:string,next:string)=>
  `invoke-static {${owner},${data},${next}}, ${rows}->replace(${adapter}Ljava/util/ArrayList;${list})V`;
type Edit=(path:string,fn:(s:string)=>string)=>Promise<void>;

export async function loadingUi(edit:Edit){
  // Base lists, dynamic videos, channel lists, history/suggestions and nested grids.
  for(const file of [ui+"b","smali/e5.1/l","smali/e5.1/f","smali/h5.1/a","smali/e5.1/j"]){
    await edit(file+".smali",s=>s.replace(
      /invoke-virtual \{v0\}, Ljava\/util\/ArrayList;->clear\(\)V(?=[^]*?notifyItemRangeRemoved)[^]*?invoke-virtual \{p0, v2, p1\}, Landroidx\/recyclerview\/widget\/E;->notifyItemRangeChanged\(II\)V/,
      swap("p0","v0","p1")));
  }
  for(const [file,owner,data,source] of [
    [main+"v","v0","v1","p1"],[main+"x","v0","v1","p1"],
    ["smali/m5/g","v3","v6","p1"],["smali/m5/a","v2","v4","v0"]
  ]){
    await edit(file+".smali",s=> {
      const end=s.indexOf("->notifyItemRangeChanged(II)V");
      const start=s.lastIndexOf(`invoke-virtual {${data}}, Ljava/util/ArrayList;->clear()V`,end);
      if(start<0 || !s.slice(start,end).includes("notifyItemRangeRemoved")) throw Error(file);
      return s.slice(0,start)+swap(owner,data,source)+s.slice(end+"->notifyItemRangeChanged(II)V".length);
    });
  }
  // After deduplication even a nonempty page can contribute zero new rows.
  for(const file of [ui+"b","smali/e5.1/l","smali/m5/g",main+"i.1"]){
    await edit(file+".smali",s=>{
      if(file==="smali/e5.1/l") s=s.replace(
        /if-ne p1, v4, :cond_4[^]*?notifyItemInserted\(I\)V[^]*?\n    :cond_4[^]*?move-result p1/,"");
      return s.replace(/invoke-virtual (\{\w+, \w+, \w+\}), Landroidx\/recyclerview\/widget\/E;->notifyItemRangeInserted\(II\)V/,
        `invoke-static $1, ${rows}->inserted(${adapter}II)V`);
    });
  }
  await edit("smali/e5.1/d.smali",s=>s.replace(
    /invoke-virtual \{v0\}, Ljava\/util\/ArrayList;->clear\(\)V[^]*?notifyItemRangeRemoved\(II\)V/,
    `new-instance v2, Ljava/util/ArrayList;
    invoke-direct {v2}, Ljava/util/ArrayList;-><init>()V`)
    .replace(/invoke-virtual \{v0, v1\}, Ljava\/util\/ArrayList;->add\(Ljava\/lang\/Object;\)Z[^]*?notifyItemRangeChanged\(II\)V/,
    `invoke-virtual {v2,v1}, Ljava/util/ArrayList;->add(Ljava/lang/Object;)Z
    invoke-virtual {v2,p1}, Ljava/util/ArrayList;->addAll(Ljava/util/Collection;)Z
    ${swap("p0","v0","v2")}`));

  // Search categories are a pager, not ordinary rows: new queries need new fragments.
  await edit("smali/e5.1/j.smali",s=>s.replace(
    "invoke-virtual {p0, v1, p1}, Landroidx/recyclerview/widget/E;->notifyItemRangeChanged(II)V",
    "invoke-virtual {p0, v1, p1}, Landroidx/recyclerview/widget/E;->notifyItemRangeInserted(II)V"));
  // Reserve the middle column even before history/suggestions have arrived.
  await edit("res/layout/fragment_search_new.xml",s=>s.replace(
    'android:id="@id/recycler_view_center" android:visibility="gone"',
    'android:id="@id/recycler_view_center" android:visibility="invisible"'));
  for(const name of ["E","H"]){
    await edit(main+name+".smali",s=>s.replace(/const\/16 (\w+), 0x8/g,"const/4 $1, 0x4"));
  }
  await edit(main+"J.smali",s=>s.replace(
    "invoke-virtual {v1, v0}, "+rv+"->setAdapter("+adapter+")V",`$&
    sget-object v2, ${rows}->trending:${list}
    if-eqz v2,:hot_placeholder
    invoke-virtual {v0,v2}, Lh5/a;->a(${list})V
    goto :hot_ready
    :hot_placeholder
    const/4 v2,0x1
    invoke-static {v1,v2}, ${loading}->show(Landroid/view/View;I)V
    :hot_ready`));
  const clearHot=`iget-object v0,p0,${fragment}main/D;->a:${search}
    iget-object v0,v0,${search}->J0:${rv}
    invoke-static {v0}, ${loading}->hide(Landroid/view/View;)V`;
  await edit(main+"D.smali",s=>s
    .replace(/(onFailure\(Ljava\/lang\/Throwable;\)V\s+)\.locals 0/,`$1.locals 1\n    ${clearHot}`)
    .replace(/(onResponse\(Ljava\/lang\/Object;\)V\s+\.locals 1)/,`$1\n    ${clearHot}`)
    .replace("invoke-virtual {v0, p1}, Lh5/a;->a",`invoke-static {p1}, ${rows}->remember(${list})V
    $&`));

  // Start the independent feed and following calls together. Only feed callbacks
  // own the video grid's cursor, progress state and scroll position.
  await edit(main+"l.smali",s=>s.replace(
    "invoke-virtual {p0, v0}, Lcom/xx/blbl/ui/j;->e0(Z)V",
    `invoke-static {p0}, ${feed}->j0(${feed})V`));
  await edit(main+"h.1.smali",s=>s
    .replace(/    iput v0, v4, Lcom\/xx\/blbl\/ui\/fragment\/main\/l;->O0:I[^]*?->j0\(Lcom\/xx\/blbl\/ui\/fragment\/main\/l;\)V/,"")
    .replace("    invoke-virtual {p1, v3}, Lcom/xx/blbl/ui/j;->e0(Z)V",""));
  await edit(main+"i.1.smali",s=>s.replace(`    invoke-static {v0}, ${feed}->j0(${feed})V`,""));
  await edit(main+"g.1.smali",s=>s.replace("    invoke-virtual {p1, v0}, Lcom/xx/blbl/ui/j;->e0(Z)V",""));
  await edit(main+"c.1.smali",s=>s.replace(
    "    invoke-virtual {p1, v0}, Landroidx/recyclerview/widget/LinearLayoutManager;->C0(I)V",""));

  // For a refresh with visible content keep that content interactive. A skeleton
  // is only needed on a cold, empty grid. Leave non-list progress views alone.
  const base=fragment+"b;";
  await edit(ui+"j.smali",s=>s.replace(/(\.method public final e0\(Z\)V\s+)\.locals 1/,`$1.locals 3
    instance-of v0,p0,${feed}
    if-eqz v0,:base_grid
    move-object v0,p0
    check-cast v0,${feed}
    iget-object v0,v0,${feed}->H0:${rv}
    const/4 v1,0x3
    goto :grid
    :base_grid
    instance-of v0,p0,${base}
    if-eqz v0,:normal_progress
    move-object v0,p0
    check-cast v0,${base}
    invoke-virtual {v0}, ${base}->k0()I
    move-result v1
    iget-object v0,v0,${base}->G0:${rv}
    :grid
    if-eqz p1,:hide_grid
    if-lez v1,:normal_progress
    invoke-static {v0,v1}, ${loading}->show(Landroid/view/View;I)V
    const/4 p1,0x0
    goto :normal_progress
    :hide_grid
    invoke-static {v0}, ${loading}->hide(Landroid/view/View;)V
    :normal_progress`));
}

// The pagination footer is an adapter item too. Its visibility changes
// independently of page delivery (including the final, short page).
export async function footer(edit:Edit){
  const owner="Lcom/xx/blbl/ui/b;";
  await edit(ui+"b.smali",s=>s+`
.method public final setFooter(Z)V
    .locals 2
    iget-boolean v0,p0,${owner}->c:Z
    if-eq v0,p1,:done
    iput-boolean p1,p0,${owner}->c:Z
    iget-object v0,p0,${owner}->b:Ljava/util/ArrayList;
    invoke-virtual {v0}, Ljava/util/ArrayList;->size()I
    move-result v0
    if-eqz p1,:removed
    invoke-virtual {p0,v0}, ${adapter}->notifyItemInserted(I)V
    goto :done
    :removed
    invoke-virtual {p0,v0}, ${adapter}->notifyItemRemoved(I)V
    :done
    return-void
.end method
`);
  for(const file of [ui+"fragment/b",ui+"fragment/detail/a","smali/r2.1/k","smali/e5.1/j","smali/y5.1/d","smali/w5/c"]){
    await edit(file+".smali",s=>s.replace(/iput-boolean (\w+), (\w+), Lcom\/xx\/blbl\/ui\/b;->c:Z/g,
        `invoke-virtual {$2,$1}, ${owner}->setFooter(Z)V`));
  }
}

// A later keystroke, sort change or recycled page invalidates earlier responses.
export async function requests(edit:Edit){
  const callback=fragment+"main/G;";
  await edit(main+"J.smali",s=>s
    .replace("# instance fields","# instance fields\n.field public pendingQuery:"+callback)
    .replace(/(\.method public final (?:l0\(\)|m0\(Ljava\/lang\/String;\)|k0\(\))V\s+\.locals \d+)/g,
      `$1
    const/4 v0,0x0
    iput-object v0,p0,${search}->pendingQuery:${callback}`)
    .replace(/(invoke-direct \{(v[12]), p0, v\d\}, Lcom\/xx\/blbl\/ui\/fragment\/main\/G;-><init>[^\n]+)/g,
      `$1\n    iput-object $2,p0,${search}->pendingQuery:${callback}`));
  await edit(main+"G.smali",s=>s.replace(/(\.method public final on(?:Response|Failure)\([^\n]+\s+\.locals \d+)/g,
    `$1
    iget-object v0,p0,${callback}->b:${search}
    iget-object v0,v0,${search}->pendingQuery:${callback}
    if-eq v0,p0,:current_request
    return-void
    :current_request`));

  await edit("smali/y5.1/d.smali",s=>s
    .replace("# instance fields","# instance fields\n.field public pendingPage:Lr2/k;")
    .replace(/(\.method public final c\(\)V\s+\.locals 7)/,`$1
    iget v0,p0,Ly5/d;->v:I
    const/4 v1,0x1
    if-ne v0,v1,:page_request
    iget-object v0,p0,Ly5/d;->c:${rv}
    invoke-virtual {v0}, ${rv}->getAdapter()${adapter}
    move-result-object v1
    instance-of v2,v1,Lcom/xx/blbl/ui/b;
    if-eqz v2,:page_request
    check-cast v1,Lcom/xx/blbl/ui/b;
    iget-object v1,v1,Lcom/xx/blbl/ui/b;->b:Ljava/util/ArrayList;
    invoke-virtual {v1}, Ljava/util/ArrayList;->isEmpty()Z
    move-result v1
    if-eqz v1,:page_request
    iget-object v1,p0,Ly5/d;->d:Lcom/xx/blbl/ui/view/WrapContentGirdLayoutManager;
    iget v1,v1,Landroidx/recyclerview/widget/GridLayoutManager;->Z:I
    invoke-static {v0,v1}, ${loading}->show(Landroid/view/View;I)V
    :page_request`)
    .replace("invoke-direct {v6, p0, v0}, Lr2/k;-><init>(Ljava/lang/Object;I)V",
      "$&\n    iput-object v6,p0,Ly5/d;->pendingPage:Lr2/k;"));
  await edit("smali/r2.1/k.smali",s=>s.replace(/check-cast (p1|v0), Ly5\/d;/g, (match,holder)=>{
    const tmp=holder==="p1"?"v0":"v1";
    return `${match}
    iget-object ${tmp},${holder},Ly5/d;->pendingPage:Lr2/k;
    if-eq ${tmp},p0,:active_page
    return-void
    :active_page
    iget-object ${tmp},${holder},Ly5/d;->c:${rv}
    invoke-static {${tmp}}, ${loading}->hide(Landroid/view/View;)V`;
  }));
  // An async disk read must never replace an already-populated network list.
  await edit(ui+"h.smali",s=>s.replace(".method public final invokeSuspend(Ljava/lang/Object;)Ljava/lang/Object;\n    .locals 2",
    ".method public final invokeSuspend(Ljava/lang/Object;)Ljava/lang/Object;\n    .locals 3")
    .replace("invoke-virtual {p1, v0}, Lcom/xx/blbl/ui/j;->X(Ljava/lang/Object;)V",`instance-of v1,p1,${fragment}b;
    if-eqz v1,:apply_cache
    move-object v1,p1
    check-cast v1,${fragment}b;
    iget-object v1,v1,${fragment}b;->I0:Lcom/xx/blbl/ui/b;
    if-eqz v1,:skip_cache
    iget-object v1,v1,Lcom/xx/blbl/ui/b;->b:Ljava/util/ArrayList;
    invoke-virtual {v1}, Ljava/util/ArrayList;->isEmpty()Z
    move-result v1
    if-eqz v1,:skip_cache
    :apply_cache
    $&
    :skip_cache`));
}

export async function feedSelection(edit:Edit){
  const result=fragment+"main/d;";
  // Cached creators may already be navigable before the network list arrives.
  // Keep the selected creator and its position stable for the current visit.
  await edit(main+"h.1.smali",s=>s.replace("invoke-virtual {v5, p1}, Le5/d;->b(Ljava/util/List;)V",
    `iget v6,v5,Le5/d;->c:I
    if-nez v6,:cond_0
    $&`));
  await edit(main+"f.1.smali",s=>s.replace("invoke-virtual {p1, v0}, Le5/d;->b(Ljava/util/List;)V",
    `iget-object v1,p1,Le5/d;->b:Ljava/util/ArrayList;
    invoke-virtual {v1}, Ljava/util/ArrayList;->size()I
    move-result v1
    add-int/lit8 v1,v1,-0x1
    if-gtz v1,:cond_0
    $&`));
  await edit(main+"l.smali",s=>s
    .replace("# instance fields","# instance fields\n.field public pendingCreator:"+result)
    .replace(/(\.method public static final j0\([^\n]+\s+\.locals 5)/,`$1
    const/4 v0,0x0
    iput-object v0,p0,${feed}->pendingCreator:${result}`)
    .replace(`invoke-direct {v3, p0, v4}, ${result}-><init>(${feed}I)V`,
      `$&\n    iput-object v3,p0,${feed}->pendingCreator:${result}`));
  await edit(main+"d.1.smali",s=>s.replace(/(\.method public on(?:Response|Failure)\([^\n]+\s+\.locals \d+)/g,
    `$1
    iget-object v0,p0,${result}->b:${feed}
    iget-object v1,v0,${feed}->I0:Le5/d;
    if-eqz v1,:obsolete
    iget v2,p0,${result}->a:I
    if-nez v2,:single_creator
    iget v1,v1,Le5/d;->c:I
    if-eqz v1,:current
    goto :obsolete
    :single_creator
    iget-object v0,v0,${feed}->pendingCreator:${result}
    if-eq v0,p0,:current
    :obsolete
    return-void
    :current`));
}
