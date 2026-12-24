    # OkHttp has already applied its cookie jar here, including login state.
    iget-object v1, v0, LO6/b;->b:Ljava/lang/Object;
    invoke-virtual {v1}, Ljava/lang/Object;->toString()Ljava/lang/String;
    move-result-object v1
    iget-object v2, v0, LO6/b;->c:Ljava/lang/Object;
    check-cast v2, Lokhttp3/p;
    const-string v3, "Cookie"
    invoke-virtual {v2,v3}, Lokhttp3/p;->b(Ljava/lang/String;)Ljava/lang/String;
    move-result-object v2
    invoke-static {v1,v2}, Ltv/piliplus/Api;->cookies(Ljava/lang/String;Ljava/lang/String;)Ljava/lang/String;
    move-result-object v1
    if-eq v1,v2,:device_done
    invoke-virtual {v0}, LO6/b;->l()La1/i;
    move-result-object v0
    invoke-virtual {v0,v3,v1}, La1/i;->k(Ljava/lang/String;Ljava/lang/String;)V
    invoke-virtual {v0}, La1/i;->i()LO6/b;
    move-result-object v0
    :device_done
