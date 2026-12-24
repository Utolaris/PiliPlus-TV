
.method private bindCover(Lv5/a;Ljava/lang/Object;)V
    .locals 3
    iget-object v0, p1, Lv5/a;->c:Landroidx/appcompat/widget/LinearLayoutCompat;
    const v1, 0x7f0a017c
    invoke-virtual {v0,v1}, Landroid/view/View;->findViewById(I)Landroid/view/View;
    move-result-object v0
    check-cast v0, Landroid/widget/ImageView;
    instance-of v1, p2, Lcom/xx/blbl/model/series/UgcEpisodeModel;
    if-eqz v1, :page
    check-cast p2, Lcom/xx/blbl/model/series/UgcEpisodeModel;
    invoke-virtual {p2}, Lcom/xx/blbl/model/series/UgcEpisodeModel;->getArc()Lcom/xx/blbl/model/video/VideoModel;
    move-result-object v2
    if-eqz v2, :fallback
    invoke-virtual {v2}, Lcom/xx/blbl/model/video/VideoModel;->getPic()Ljava/lang/String;
    move-result-object v1
    goto :check
    :page
    instance-of v1, p2, Lcom/xx/blbl/model/video/VideoPvModel;
    if-eqz v1, :series
    check-cast p2, Lcom/xx/blbl/model/video/VideoPvModel;
    invoke-virtual {p2}, Lcom/xx/blbl/model/video/VideoPvModel;->getFirst_frame()Ljava/lang/String;
    move-result-object v1
    goto :check
    :series
    check-cast p2, Lcom/xx/blbl/model/episode/EpisodeModel;
    invoke-virtual {p2}, Lcom/xx/blbl/model/episode/EpisodeModel;->getCover()Ljava/lang/String;
    move-result-object v1
    :check
    invoke-static {v1}, Landroid/text/TextUtils;->isEmpty(Ljava/lang/CharSequence;)Z
    move-result v2
    if-eqz v2, :load
    :fallback
    const-string v1, ""
    iget-object v2, p0, Le5/c;->video:Lcom/xx/blbl/model/video/VideoModel;
    if-eqz v2, :load
    invoke-virtual {v2}, Lcom/xx/blbl/model/video/VideoModel;->getPic()Ljava/lang/String;
    move-result-object v1
    if-nez v1, :load
    const-string v1, ""
    :load
    invoke-static {v1,v0}, LC5/f;->e(Ljava/lang/String;Landroid/widget/ImageView;)V
    return-void
.end method
