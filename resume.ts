const ui = "smali/com/xx/blbl/ui/";
const fragment = "Lcom/xx/blbl/ui/fragment/u;";
const info = "Lcom/xx/blbl/model/player/PlayInfoModel;";
const player = "Lcom/xx/blbl/ui/view/exoplayer/MyPlayerView;";
const resume = "Ltv/piliplus/Resume;";
const frame = "Landroid/widget/FrameLayout;";

export async function resumePlayback(edit:(path:string,fn:(s:string)=>string)=>Promise<void>) {
  await edit("smali/com/xx/blbl/model/player/PlayInfoModel.smali",s=>s.replace("# instance fields",
    ["last_play_time","last_play_cid","timelength"].map(name=>`.field public ${name}:J
    .annotation runtime La4/b;
        value = "${name}"
    .end annotation
.end field`).join("\n")));
  await edit(ui+"fragment/u.smali",s=>s
    // Discard the startup toast and the former three-second Back shortcut.
    .replace(/    :cond_11\n    iget-wide v4, v0, Lo5\/e;->d0:J[^]*?    :cond_12\n/,"    :cond_11\n    :cond_12\n")
    .replace(/(\.method public final b0\(\)Z[^]*?    :cond_0\n)[^]*?    :cond_2\n/,"$1    const/4 v6, 0x1\n    :cond_2\n")
    .replace(/(\.method public final Y\([^]*?    :cond_0\n)/,`$1    invoke-direct {v0,v4}, ${fragment}->prepareResume(${info})V
`)
    .replace(/(\.method public final a0\(\)V\n    .locals 8\n)/,`$1    iget-object v0,p0,${fragment}->s0:Landroidx/media3/exoplayer/F;
    if-eqz v0,:no_save
    invoke-virtual {v0}, Landroidx/media3/exoplayer/F;->H()J
    move-result-wide v1
    iget-object v0,p0,${fragment}->r0:${player}
    invoke-static {v0,v1,v2}, ${resume}->save(${frame}J)V
    :no_save
`)+`
.method private prepareResume(${info})V
    .locals 14
    iget-object v13,p0,${fragment}->G0:Lo5/e;
    iget-boolean v0,v13,Lo5/e;->t0:Z
    if-nez v0,:done
    iget-object v0,v13,Lo5/e;->b:Lcom/xx/blbl/model/video/VideoModel;
    if-eqz v0,:done
    invoke-virtual {v0}, Lcom/xx/blbl/model/video/VideoModel;->getCid()J
    move-result-wide v3
    iget-object v0,v13,Lo5/e;->S:Lc5/d;
    iget-wide v1,v0,Lc5/d;->e:J
    iget-object v0,p0,${fragment}->r0:${player}
    iget-wide v5,p1,${info}->last_play_cid:J
    iget-wide v7,p1,${info}->last_play_time:J
    iget-wide v9,p1,${info}->timelength:J
    iget-wide v11,v13,Lo5/e;->d0:J
    invoke-static/range {v0 .. v12}, ${resume}->prepare(${frame}JJJJJJ)J
    move-result-wide v1
    iput-wide v1,v13,Lo5/e;->d0:J
    :done
    return-void
.end method
`);
  await edit(ui+"fragment/o.smali",s=>s.replace("onIsPlayingChanged(Z)V\n    .locals 0",`onIsPlayingChanged(Z)V
    .locals 4
    if-eqz p1,:done
    iget-object v0,p0,Lcom/xx/blbl/ui/fragment/o;->a:${fragment}
    iget-object v1,v0,${fragment}->s0:Landroidx/media3/exoplayer/F;
    if-eqz v1,:done
    invoke-virtual {v1}, Landroidx/media3/exoplayer/F;->H()J
    move-result-wide v2
    iget-object v0,v0,${fragment}->r0:${player}
    invoke-static {v0,v2,v3}, ${resume}->playing(${frame}J)V
    :done`));
  // Consume the shortcut before focus dispatch, even with controls hidden.
  await edit("smali/x.1/c.smali",s=>s.replace("    :normal_dispatch",`$&
    invoke-static {p0,p1}, ${resume}->restart(Landroid/app/Activity;Landroid/view/KeyEvent;)${frame}
    move-result-object v0
    if-eqz v0,:normal_playback
    check-cast v0,${player}
    invoke-virtual {v0}, ${player}->restartVideo()V
    const/4 v0,0x1
    return v0
    :normal_playback`));
  await edit(ui+"view/exoplayer/MyPlayerView.smali",s=>s+`
.method public restartVideo()V
    .locals 4
    iget-object v0,p0,${player}->player:Landroidx/media3/common/G;
    if-eqz v0,:normal_key
    check-cast v0,LC1/a;
    const/4 v1,0x5
    const-wide/16 v2,0x0
    invoke-virtual {v0,v1,v2,v3}, LC1/a;->n(IJ)V
    invoke-virtual {v0}, LC1/a;->l()V
    :normal_key
    return-void
.end method
`);
  await edit("res/values/strings.xml",s=>s.replace(/    <string name="tip_play_from_history">.*<\/string>/,
    '    <string name="tip_play_from_history">已回到上次观看位置　按 ← 从头播放</string>'));
}
