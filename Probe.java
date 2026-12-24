package tv.piliplus;
import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import org.json.*;

public class Probe {
    static long room;
    static void require(boolean condition, String check) {
        if (!condition) throw new AssertionError(check);
    }
    static void checkTrack(JSONObject track, String kind) throws Exception {
        // Match DashMediaModel.playableURLs(): prefer the first non-MCDN URL.
        String selected = track.getString("base_url");
        JSONArray backups = track.optJSONArray("backup_url");
        for (int i=0; backups!=null && i<backups.length(); i++) {
            if (!selected.contains("szbdyd.com") && !selected.contains("mcdn.bilivideo.")) break;
            String next = backups.getString(i);
            if (!next.contains("szbdyd.com") && !next.contains("mcdn.bilivideo.")) selected=next;
        }
        HttpURLConnection media = (HttpURLConnection)new URL(selected).openConnection();
        media.setConnectTimeout(6000);
        media.setReadTimeout(9000);
        Api.playerHeaders().forEach(media::setRequestProperty);
        media.setRequestProperty("Range","bytes=0-1023");
        try {
            int status = media.getResponseCode();
            require(status==206, kind+" HTTP "+status);
            try (InputStream stream = media.getInputStream()) {
                byte[] part = stream.readNBytes(1024);
                require(part.length==1024 && new String(part,4,4,StandardCharsets.US_ASCII).equals("ftyp"),kind+" MP4 header");
            }
            System.out.println("  "+kind+" HTTP 206, 1024 bytes, MP4");
        } finally { media.disconnect(); }
    }
    static void check(String arg) throws Exception {
        String raw = arg.startsWith("https:") ? arg : "https://api.bilibili.com/"+arg;
        raw = raw.replace("ROOM_ID",Long.toString(room));
        String url = Api.rewrite(raw);
        HttpURLConnection c = (HttpURLConnection)new URL(url).openConnection();
        c.setConnectTimeout(6000);
        c.setReadTimeout(9000);
        c.setRequestProperty("User-Agent",Api.UA);
        String cookie = Api.cookies(url,null);
        require(cookie != null && cookie.contains("buvid3=") && cookie.contains("buvid4=") && cookie.contains("b_nut="),"device registration");
        c.setRequestProperty("Cookie",cookie);
        c.setRequestProperty("Referer",Api.referer(url));
        c.setRequestProperty("Origin",Api.origin(url));
        byte[] bytes;
        try (InputStream in = c.getInputStream()) { bytes = in.readAllBytes(); }
        finally { c.disconnect(); }
        String path = new URL(raw).getPath();
        if (path.endsWith("seg.so")) {
            require(bytes.length > 10 && bytes[0]==10,"danmaku protobuf");
            return;
        }
        String body = new String(bytes,StandardCharsets.UTF_8);
        if (Api.adapt(raw)) body = new String(Api.response(raw,body),StandardCharsets.UTF_8);
        JSONObject root = new JSONObject(body);
        require(root.getInt("code")==0,"code="+root.getInt("code"));
        JSONObject d = root.optJSONObject("data");
        switch (path) {
            case "/x/web-interface/index/top/feed/rcmd": d.getJSONArray("item").getJSONObject(0).getString("title"); break;
            case "/x/web-interface/view/detail": require(d.getJSONObject("View").getLong("cid")==62131,"cid"); break;
            case "/x/web-interface/search/all/v2":
            case "/x/web-interface/search/type": require(d.getJSONArray("result").length()>0,"results"); break;
            case "/x/player/playurl":
            case "/pgc/player/web/playurl":
                JSONObject stream = d==null ? root.getJSONObject("result") : d;
                JSONObject dash = stream.getJSONObject("dash");
                for (String kind : new String[]{"video","audio"}) {
                    JSONObject track = dash.getJSONArray(kind).getJSONObject(0);
                    checkTrack(track,kind);
                }
                break;
            case "/x/player/v2": d.getJSONObject("subtitle"); break;
            case "/x/space/arc/list":
                d.getJSONArray("archives").getJSONObject(0).getString("bvid");
                d.getBoolean("has_more"); break;
            case "/x/space/wbi/acc/info": require(d.getLong("mid")==2,"mid"); break;
            case Api.CHANNEL:
                d.getJSONArray("list").getJSONObject(0).getString("bvid");
                d.getBoolean("has_more"); require(d.getInt("page")==2,"page"); break;
            case "/x/web-interface/ranking/v2":
            case "/x/web-interface/popular":
            case "/pgc/season/index/result":
            case "/xlive/web-interface/v1/second/getList": require(d.getJSONArray("list").length()>0,"list"); break;
            case "/xlive/web-interface/v1/index/getList":
                room = d.getJSONArray("recommend_room_list").getJSONObject(0).getLong("roomid");
                require(room>0,"room"); break;
            case "/room/v1/Room/playUrl":
                require(d.getJSONArray("durl").getJSONObject(0).getString("url").startsWith("http"),"live URL");
                require(d.getJSONArray("quality_description").length()>0,"live quality"); break;
            case "/xlive/web-room/v1/index/getDanmuInfo": require(d.getJSONArray("host_list").length()>0,"hosts"); break;
            case "/pgc/web/timeline": require(root.getJSONArray("result").length()>0,"timeline"); break;
            case "/pgc/view/web/season": root.getJSONObject("result").getJSONArray("episodes").getJSONObject(0).getLong("cid"); break;
            case "/room/v1/Area/getList":
            case "/x/web-interface/archive/related": require(root.getJSONArray("data").length()>0,"entries"); break;
            case "/main/suggest": root.getJSONObject("result"); break;
            case "/main/hotword": require(root.getJSONArray("list").length()>0,"hot words"); break;
            case "/x/passport-login/web/qrcode/generate": require(!d.getString("qrcode_key").isEmpty(),"QR key"); break;
            case "/pgc/page/pc/bangumi/tab":
            case "/pgc/page/pc/cinema/tab": require(d.getJSONArray("modules").length()>0,"modules"); break;
            case "/x/player/online/total": d.get("total"); break;
            case "/x/web-interface/zone": d.get("zone_id"); break;
            default: require(root.has("data"),"data");
        }
    }
    public static void main(String[] args) throws Exception {
        int failures=0;
        for (String arg:args) {
            String label=arg.split("\\?")[0];
            try { check(arg); System.out.println("PASS "+label); }
            catch(Exception | AssertionError e) {
                failures++;
                System.out.println("FAIL "+label+" "+e.getMessage());
            }
        }
        if (failures>0) System.exit(1);
    }
}
