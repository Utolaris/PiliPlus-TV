package tv.piliplus;
import java.net.*;
import java.io.*;
import org.json.*;
class Compare {
 public static void main(String[] args) throws Exception {
  String url=Api.rewrite("https://api.bilibili.com/x/player/playurl?bvid=BV1xx411c7mD&cid=62131&fnval=16&fourk=0&qn=64");
  HttpURLConnection c=(HttpURLConnection)new URL(url).openConnection();
  c.setRequestProperty("User-Agent",Api.UA);
  c.setRequestProperty("Cookie",Api.cookies(url,null));
  c.setRequestProperty("Referer",Api.referer(url));
  c.setRequestProperty("Origin",Api.origin(url));
  JSONObject dash=new JSONObject(new String(c.getInputStream().readAllBytes())).getJSONObject("data").getJSONObject("dash");
  for(String kind:new String[]{"video","audio"}){
   JSONObject t=dash.getJSONArray(kind).getJSONObject(0);
   JSONArray urls=t.getJSONArray("backup_url");
   for(int i=0;i<urls.length();i++){
   URL u=new URL(urls.getString(i));
   for(String mode:new String[]{"old","pili","mobile"}){
    HttpURLConnection h=(HttpURLConnection)u.openConnection();
    h.setConnectTimeout(4000);h.setReadTimeout(4000);
    h.setRequestProperty("User-Agent",mode.equals("pili")?"Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/15.2 Safari/605.1.15":Api.UA);
    h.setRequestProperty("Referer",mode.equals("old")?"https://www.bilibili.com/video/BVBV1xx411c7mD":"https://www.bilibili.com");
    if(mode.equals("old"))h.setRequestProperty("Origin","https://www.bilibili.com/");
    h.setRequestProperty("Range","bytes=0-1023");
    System.out.println(kind+" "+u.getHost()+" "+mode+" "+h.getResponseCode()+" "+h.getHeaderField("Content-Range"));
    h.disconnect();
   }
   }
  }
 }
}
