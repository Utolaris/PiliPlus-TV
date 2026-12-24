.method public intercept(Lokhttp3/s;)Lokhttp3/E;
    .locals 11
    check-cast p1, Lr6/f;
    iget-object v0, p1, Lr6/f;->e:LO6/b;
    invoke-virtual {v0}, LO6/b;->l()La1/i;
    move-result-object v0
    iget-object v1, v0, La1/i;->a:Ljava/lang/Object;
    invoke-virtual {v1}, Ljava/lang/Object;->toString()Ljava/lang/String;
    move-result-object v1
    move-object v10, v1
    invoke-static {v1}, Ltv/piliplus/Api;->rewrite(Ljava/lang/String;)Ljava/lang/String;
    move-result-object v2
    if-eq v1, v2, :headers
    new-instance v3, Lokhttp3/q;
    invoke-direct {v3}, Lokhttp3/q;-><init>()V
    const/4 v4, 0x0
    invoke-virtual {v3,v4,v2}, Lokhttp3/q;->c(Lokhttp3/r;Ljava/lang/String;)V
    invoke-virtual {v3}, Lokhttp3/q;->a()Lokhttp3/r;
    move-result-object v3
    iput-object v3, v0, La1/i;->a:Ljava/lang/Object;
    :headers
    const-string v1, "Origin"
    invoke-static {v2}, Ltv/piliplus/Api;->origin(Ljava/lang/String;)Ljava/lang/String;
    move-result-object v3
    invoke-virtual {v0,v1,v3}, La1/i;->k(Ljava/lang/String;Ljava/lang/String;)V
    const-string v1, "Referer"
    invoke-static {v2}, Ltv/piliplus/Api;->referer(Ljava/lang/String;)Ljava/lang/String;
    move-result-object v3
    invoke-virtual {v0,v1,v3}, La1/i;->k(Ljava/lang/String;Ljava/lang/String;)V
    const-string v1, "User-Agent"
    iget-object v3, p0, Lcom/xx/blbl/network/NetworkManager$HeaderInterceptor;->this$0:Lcom/xx/blbl/network/NetworkManager;
    invoke-virtual {v3}, Lcom/xx/blbl/network/NetworkManager;->getCurrentUA()Ljava/lang/String;
    move-result-object v3
    invoke-virtual {v0,v1,v3}, La1/i;->k(Ljava/lang/String;Ljava/lang/String;)V
    invoke-virtual {v0}, La1/i;->i()LO6/b;
    move-result-object v0
    invoke-virtual {p1,v0}, Lr6/f;->b(LO6/b;)Lokhttp3/E;
    move-result-object v0
    invoke-static {v10}, Ltv/piliplus/Api;->adapt(Ljava/lang/String;)Z
    move-result v1
    if-eqz v1, :done
    iget-object v1, v0, Lokhttp3/E;->p:Lokhttp3/H;
    if-eqz v1, :done
    invoke-virtual {v1}, Lokhttp3/H;->c()Lokhttp3/u;
    move-result-object v5
    invoke-virtual {v1}, Lokhttp3/H;->g()Ljava/lang/String;
    move-result-object v3
    invoke-static {v10,v3}, Ltv/piliplus/Api;->response(Ljava/lang/String;Ljava/lang/String;)[B
    move-result-object v3
    new-instance v8, LB6/j;
    invoke-direct {v8}, Ljava/lang/Object;-><init>()V
    invoke-virtual {v8,v3}, LB6/j;->H([B)V
    array-length v6, v3
    int-to-long v6, v6
    const/4 v9, 0x0
    new-instance v4, Lokhttp3/G;
    invoke-direct/range {v4 .. v9}, Lokhttp3/G;-><init>(Ljava/lang/Object;JLB6/l;I)V
    invoke-virtual {v0}, Lokhttp3/E;->f()Lokhttp3/D;
    move-result-object v1
    iput-object v4, v1, Lokhttp3/D;->g:Lokhttp3/H;
    invoke-virtual {v1}, Lokhttp3/D;->a()Lokhttp3/E;
    move-result-object v0
    :done
    return-object v0
.end method
