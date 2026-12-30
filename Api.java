package tv.piliplus;

import java.io.*;
import java.net.*;
import java.security.*;
import java.util.*;
import org.json.*;

public final class Api {
    // PiliPlus playerHeaders(false) is separate from the mobile API identity.
    public static HashMap<String,String> playerHeaders() {
        HashMap<String,String> headers = new HashMap<>();
        headers.put("User-Agent","Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/15.2 Safari/605.1.15");
        headers.put("Referer","https://www.bilibili.com");
        return headers;
    }

    // PiliPlus/lib/http/browser_ua.dart: BrowserUa.mob
    public static final String UA = "Mozilla/5.0 (Linux; Android 10; SM-G975F) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.101 Mobile Safari/537.36";
    private static String device;
    private static long retryAfter;

    // Same lifetime as PiliPlus AnonymousAccount. Never manufacture a device ID.
    private static synchronized String guestCookies() {
        if (device != null || (retryAfter != 0 && System.nanoTime() - retryAfter < 0)) return device;
        HttpURLConnection spi = null;
        try {
            spi = (HttpURLConnection)new URL("https://api.bilibili.com/x/frontend/finger/spi").openConnection();
            spi.setConnectTimeout(3000);
            spi.setReadTimeout(3000);
            spi.setRequestProperty("User-Agent", UA);
            spi.setRequestProperty("Referer", "https://www.bilibili.com/");
            try (BufferedReader reader = new BufferedReader(new InputStreamReader(spi.getInputStream(),"UTF-8"))) {
                StringBuilder body = new StringBuilder();
                for (String line; (line = reader.readLine()) != null;) body.append(line);
                JSONObject root = new JSONObject(body.toString());
                if (root.getInt("code") != 0) throw new IOException("Device registration unavailable");
                JSONObject data = root.getJSONObject("data");
                String b3 = data.getString("b_3"), b4 = data.getString("b_4");
                if (!b3.matches("[A-Za-z0-9._+/-]+=*") || !b4.matches("[A-Za-z0-9._+/-]+=*"))
                    throw new IOException("Invalid device cookies");
                device = "buvid3="+b3+"; buvid4="+b4+"; b_nut="+System.currentTimeMillis()/1000;
            }
        } catch (IOException | JSONException e) {
            retryAfter = System.nanoTime() + 60_000_000_000L;
        } finally {
            if (spi != null) spi.disconnect();
        }
        return device;
    }

    public static String cookies(String url, String existing) throws IOException {
        URL target = new URL(url);
        String host = target.getHost();
        if (!"https".equals(target.getProtocol()) ||
            !(host.equals("bilibili.com") || host.endsWith(".bilibili.com"))) return existing;
        if (existing != null && (existing.contains("buvid3=") || existing.contains("buvid4="))) return existing;
        return merge(existing,guestCookies());
    }

    static String merge(String existing, String issued) {
        if (issued == null) return existing;
        if (existing == null || existing.isEmpty()) return issued;
        if (existing.contains("b_nut=")) issued = issued.split("; b_nut=",2)[0];
        return existing+"; "+issued;
    }
    static final String LIVE = "/xlive/web-room/v2/index/getRoomPlayInfo";
    static final String PGC = "/pgc/player/web/v2/playurl";
    static final String SPACE = "/x/space/wbi/arc/search";
    static final String CHANNEL = "/x/web-interface/web/channel/featured/list";
    static final String FEED = "/x/polymer/web-dynamic/desktop/v1/feed/video";
    static final String FOLLOW = "/dynamic_svr/v1/dynamic_svr/w_dyn_uplist";
    static final int[] ORDER = {46,47,18,2,53,8,23,32,15,50,10,31,58,3,45,35,27,43,5,49,33,9,42,19,29,28,14,39,12,38,41,13};
    private static String key;
    private static long day;

    private static String basename(String url) throws IOException {
        String file = new URL(url).getPath();
        String name = file.substring(file.lastIndexOf('/') + 1).split("\\.")[0];
        if (!name.matches("[0-9a-fA-F]{32}")) throw new IOException("Invalid WBI image name");
        return name;
    }

    // Fetch once per China calendar day, including when nav returns guest code -101.
    private static synchronized String mixin(long now) throws IOException {
        long today = (now + 28800) / 86400;
        if (key != null && day == today) return key;
        HttpURLConnection nav = (HttpURLConnection)new URL("https://api.bilibili.com/x/web-interface/nav").openConnection();
        nav.setConnectTimeout(6000);
        nav.setReadTimeout(6000);
        nav.setRequestProperty("User-Agent", UA);
        String cookie = guestCookies();
        if (cookie != null) nav.setRequestProperty("Cookie",cookie);
        nav.setRequestProperty("Referer", "https://www.bilibili.com/");
        try (BufferedReader in = new BufferedReader(new InputStreamReader(nav.getInputStream(), "UTF-8"))) {
            StringBuilder body = new StringBuilder();
            for (String line; (line = in.readLine()) != null;) body.append(line);
            JSONObject img = new JSONObject(body.toString()).getJSONObject("data").getJSONObject("wbi_img");
            String source = basename(img.getString("img_url")) + basename(img.getString("sub_url"));
            StringBuilder result = new StringBuilder();
            for (int i : ORDER) result.append(source.charAt(i));
            day = today;
            return key = result.toString();
        } catch (JSONException e) {
            throw new IOException("Missing WBI keys", e);
        } finally {
            nav.disconnect();
        }
    }

    static String encode(String value) throws IOException {
        return URLEncoder.encode(value,"UTF-8").replace("+","%20").replace("%7E","~");
    }

    static String sign(TreeMap<String,String> params, long now, String secret) throws IOException {
        params.remove("w_rid");
        params.put("wts", Long.toString(now));
        StringBuilder query = new StringBuilder();
        for (Map.Entry<String,String> e : params.entrySet()) {
            if (query.length() > 0) query.append('&');
            query.append(encode(e.getKey())).append('=').append(encode(e.getValue().replaceAll("[!'()*]", "")));
        }
        try {
            byte[] digest = MessageDigest.getInstance("MD5").digest((query.toString()+secret).getBytes("UTF-8"));
            query.append("&w_rid=");
            String hex = "0123456789abcdef";
            for (byte b : digest) query.append(hex.charAt((b & 255) >>> 4)).append(hex.charAt(b & 15));
            return query.toString();
        } catch (NoSuchAlgorithmException e) { throw new IOException(e); }
    }

    public static String rewrite(String raw) throws IOException {
        URL url = new URL(raw);
        String path = url.getPath();
        if (url.getHost().equals("api.vc.bilibili.com") && path.equals(FOLLOW))
            return "https://api.bilibili.com/x/polymer/web-dynamic/v1/portal?up_list_more=1&web_location=333.1365";
        if (url.getHost().equals("passport.bilibili.com") && path.equals("/x/passport-login/captcha"))
            return raw.replace("http://","https://");
        boolean live = url.getHost().equals("api.live.bilibili.com");
        if (!live && !url.getHost().equals("api.bilibili.com")) return raw;
        TreeMap<String,String> p = new TreeMap<>();
        if (url.getQuery() != null) for (String part : url.getQuery().split("&")) {
            String[] pair = part.split("=",2);
            p.put(URLDecoder.decode(pair[0],"UTF-8"), pair.length == 1 ? "" : URLDecoder.decode(pair[1],"UTF-8"));
        }
        switch (path) {
            case "/x/relation/followers":
            case "/x/relation/followings":
                return raw.replace("/x/relation/followers?", "/x/relation/fans?") + "&order=desc";
            case "/x/web-interface/history/cursor":
                return raw + "&type=all&max=0";
            case FEED:
                return "https://api.bilibili.com/x/polymer/web-dynamic/v1/feed/all?type=video&features=itemOpusStyle,listOnlyfans,ugcDelete,eva3CardVideo"
                    + (p.containsKey("offset") ? "&offset=" + encode(p.get("offset")) : "");
            case CHANNEL:
                String title = p.get("offset"), page = p.get("page_size");
                p.clear();
                p.put("keyword",title); p.put("page",page);
                p.put("page_size","30"); p.put("search_type","video");
                p.put("platform","pc"); p.put("web_location","1430654");
                p.put("highlight","0");
                path = "/x/web-interface/wbi/search/type";
                break;
            case "/x/web-interface/index/top/feed/rcmd":
                path = "/x/web-interface/wbi/index/top/feed/rcmd";
                p.put("fresh_type","0".equals(p.get("fresh_idx")) ? "0" : "4");
                p.put("x_num","3"); p.put("y_num","4");
                p.put("pc_wx_install","0"); p.put("pc_wx_gm_install","0");
                break;
            case "/x/web-interface/search/all/v2":
            case "/x/web-interface/search/type":
            case "/x/web-interface/wbi/search/all/v2":
            case "/x/web-interface/wbi/search/type":
                path = path.replace("/web-interface/search/", "/web-interface/wbi/search/");
                p.put("web_location","1430654");
                p.put("platform","pc");
                p.remove("__refresh__");
                if (path.endsWith("/all/v2")) p.put("search_type","all");
                break;
            case "/pgc/player/web/playurl":
                path = PGC;
                
                // Both playback routes use the logged-in cookie jar, never SESSDATA in a URL.
            case "/x/player/playurl":
            case "/x/player/wbi/playurl":
                if (!path.equals(PGC)) path = "/x/player/wbi/playurl";
                p.remove("session");
                p.put("web_location","1315873"); p.put("voice_balance","0");
                p.put("fnver","0");
                break;
            case "/x/player/v2":
            case "/x/player/wbi/v2":
                path = "/x/player/wbi/v2";
                if (p.containsKey("avid")) p.put("aid", p.remove("avid"));
                break;
            case "/x/space/arc/list":
                path = SPACE;
                p.put("tid","0"); p.put("order","pubdate"); p.put("platform","web");
                p.put("web_location","333.1387"); p.put("order_avoided","true");
                break;
            case "/room/v1/Room/playUrl":
                if (!live || !p.containsKey("cid") || !p.containsKey("quality")) return raw;
                path = LIVE;
                p.put("room_id",p.remove("cid")); p.put("qn",p.remove("quality"));
                p.put("protocol","0,1"); p.put("format","0,1,2"); p.put("codec","0,1,2");
                p.put("ptype","8"); p.put("dolby","5"); p.put("panorama","1");
                p.put("web_location","444.8");
                break;
            case "/xlive/web-interface/v1/second/getList":
                p.put("web_location","444.8"); p.put("page_size","20");
                break;
            case "/xlive/web-room/v1/index/getDanmuInfo":
                p.put("web_location","444.8"); p.put("type","0");
                break;
            case "/x/space/wbi/acc/info":
            case "/x/web-interface/ranking/v2":
            case "/x/v2/dm/web/seg.so":
            case "/x/web-interface/view/detail":
                break;
            default: return raw;
        }
        long now = System.currentTimeMillis()/1000;
        return "https://" + url.getHost() + path + "?" + sign(p,now,mixin(now));
    }

    public static String origin(String url) {
        if (url.startsWith("https://api.live.bilibili.com/")) return "https://live.bilibili.com";
        if (url.startsWith("https://api.bilibili.com/x/web-interface/wbi/search/")) return "https://search.bilibili.com";
        return "https://www.bilibili.com";
    }

    public static String referer(String url) throws IOException {
        String origin = origin(url);
        if (!origin.equals("https://search.bilibili.com")) return origin + "/";
        String type = "all", keyword = "";
        for (String pair : new URL(url).getQuery().split("&")) {
            if (pair.startsWith("keyword=")) keyword = pair.substring(8);
            if (pair.startsWith("search_type=")) type = pair.substring(12);
        }
        return origin + "/" + type + "?keyword=" + keyword;
    }

    private static String adapter(String url) throws IOException {
        switch (new URL(url).getPath()) {
            case "/room/v1/Room/playUrl": return LIVE;
            case "/pgc/player/web/playurl": return PGC;
            case "/x/space/arc/list": return SPACE;
            case CHANNEL: return CHANNEL;
            case FEED: return FEED;
            case FOLLOW: return FOLLOW;
            default: return "";
        }
    }

    public static boolean adapt(String url) throws IOException {
        return !adapter(url).isEmpty();
    }

    private static int duration(String text) {
        int seconds = 0;
        for (String part : text.split(":"))
            if (part.matches("[0-9]{1,4}")) seconds = seconds*60 + Integer.parseInt(part);
        return seconds;
    }

    public static byte[] response(String url, String body) throws IOException {
        String path = adapter(url);
        try {
            JSONObject root = new JSONObject(body);
            JSONObject data = root.optJSONObject(path.equals(PGC) ? "result" : "data");
            if (root.optInt("code",-1) != 0 || data == null) return body.getBytes("UTF-8");
            if (path.equals(PGC)) {
                if (data.has("video_info")) {
                    JSONObject video = data.getJSONObject("video_info");
                    JSONObject business = data.optJSONObject("play_view_business_info");
                    JSONObject status = business == null ? null : business.optJSONObject("user_status");
                    JSONObject progress = status == null ? null : status.optJSONObject("watch_progress");
                    if (progress != null) video.put("last_play_time",
                        progress.optLong("current_watch_progress",progress.optLong("current_progress")));
                    root.put("result",video);
                }
            } else if (path.equals(CHANNEL)) {
                JSONArray results = data.getJSONArray("result"), list = new JSONArray();
                for (int i=0; i<results.length(); i++) {
                    JSONObject v = results.getJSONObject(i);
                    if (v.optString("bvid").isEmpty()) continue;
                    String pic = v.optString("pic");
                    list.put(new JSONObject().put("id",v.optLong("aid")).put("bvid",v.getString("bvid"))
                        .put("name",v.optString("title").replaceAll("</?em[^>]*>",""))
                        .put("author_id",v.optLong("mid")).put("author_name",v.optString("author"))
                        .put("cover",pic.startsWith("//") ? "https:"+pic : pic)
                        .put("view_count",v.optLong("play")).put("danmaku",v.optLong("video_review"))
                        .put("like_count",v.optLong("like")).put("duration",v.optString("duration")));
                }
                data.put("list",list).put("has_more",data.optInt("page") < data.optInt("numPages"));
            } else if (path.equals(FOLLOW)) {
                JSONArray users = data.getJSONObject("up_list").getJSONArray("items");
                JSONArray items = new JSONArray();
                for (int i=0; i<users.length(); i++) {
                    JSONObject user = users.getJSONObject(i);
                    user.put("uid",user.optString("mid"));
                    items.put(new JSONObject().put("user_profile",new JSONObject().put("info",user)));
                }
                data.put("items",items);
            } else if (path.equals(FEED)) {
                JSONArray items = data.getJSONArray("items"), videos = new JSONArray();
                for (int i=0; i<items.length(); i++) {
                    JSONObject modules = items.getJSONObject(i).optJSONObject("modules");
                    if (modules == null) continue;
                    JSONObject dynamic = modules.optJSONObject("module_dynamic");
                    JSONObject major = dynamic == null ? null : dynamic.optJSONObject("major");
                    JSONObject video = major == null ? null : major.optJSONObject("archive");
                    if (video == null) continue;
                    JSONObject author = modules.optJSONObject("module_author");
                    video.put("owner",author).put("pic",video.optString("cover"))
                        .put("pubdate",author == null ? 0 : author.optLong("pub_ts"))
                        .put("duration",duration(video.optString("duration_text")));
                    JSONObject stat = video.optJSONObject("stat");
                    if (stat != null) stat.put("view",stat.optLong("play")).put("danmaku",stat.optLong("danmu"));
                    videos.put(video);
                }
                data.put("items",videos);
            } else if (path.equals(SPACE)) {
                JSONArray items = data.getJSONObject("list").getJSONArray("vlist");
                JSONObject page = data.getJSONObject("page");
                for (int i=0;i<items.length();i++) {
                    JSONObject item = items.getJSONObject(i);
                    item.put("duration",duration(item.optString("length"))).put("pubdate",item.optLong("created"));
                    item.put("owner",new JSONObject().put("mid",item.optLong("mid")).put("name",item.optString("author")));
                    item.put("stat",new JSONObject().put("view",item.optLong("play")).put("danmaku",item.optLong("video_review")));
                }
                data.put("archives",items).put("has_more",page.getLong("pn")*page.getLong("ps") < page.getLong("count"));
            } else if (path.equals(LIVE)) {
                JSONObject info = data.getJSONObject("playurl_info").getJSONObject("playurl");
                JSONArray streams = info.getJSONArray("stream");
                JSONObject chosen = null;
                int best = -1;
                for (int i=0;i<streams.length();i++) {
                    JSONArray formats = streams.getJSONObject(i).getJSONArray("format");
                    for (int j=0;j<formats.length();j++) {
                        JSONObject format = formats.getJSONObject(j);
                        JSONArray codecs = format.getJSONArray("codec");
                        for (int k=0;k<codecs.length();k++) {
                            JSONObject codec = codecs.getJSONObject(k);
                            int score = ("avc".equals(codec.optString("codec_name")) ? 2 : 0)
                                + ("ts".equals(format.optString("format_name")) ? 1 : 0);
                            if (score > best && codec.getJSONArray("url_info").length()>0) {
                                chosen = codec; best = score;
                            }
                        }
                    }
                }
                if (chosen == null) return body.getBytes("UTF-8");
                JSONArray urls = new JSONArray(), hosts = chosen.getJSONArray("url_info");
                for (int i=0;i<hosts.length();i++) {
                    JSONObject host = hosts.getJSONObject(i);
                    urls.put(new JSONObject().put("order",i+1).put("url",host.getString("host")+chosen.getString("base_url")+host.optString("extra")));
                }
                data.put("durl",urls).put("quality_description",info.optJSONArray("g_qn_desc"))
                    .put("accept_quality",chosen.optJSONArray("accept_qn")).put("current_qn",chosen.getInt("current_qn"))
                    .put("current_quality",chosen.getInt("current_qn"));
            }
            return root.toString().getBytes("UTF-8");
        } catch (JSONException e) { return body.getBytes("UTF-8"); }
    }
}
