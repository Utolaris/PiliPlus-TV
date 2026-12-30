package tv.piliplus;

import java.nio.charset.StandardCharsets;
import java.util.TreeMap;
import org.json.JSONObject;

public class Contract {
    static JSONObject adapt(String path, String data) throws Exception {
        byte[] bytes=Api.response("https://api.bilibili.com"+path,"{\"code\":0,\"data\":"+data+"}");
        return new JSONObject(new String(bytes,StandardCharsets.UTF_8)).getJSONObject("data");
    }
    public static void main(String[] args) throws Exception {
        assert Api.UA.contains("Android") && Api.UA.contains("Mobile");
        assert Api.cookies("https://notbilibili.com/",null)==null;
        assert Api.cookies("http://api.bilibili.com/",null)==null;
        String login="SESSDATA=example; bili_jct=example";
        String issued="buvid3=abc; buvid4=def; b_nut=123";
        assert Api.merge(login,issued).equals(login+"; "+issued);
        assert Api.merge(login,null).equals(login);
        assert Api.merge("b_nut=1",issued).equals("b_nut=1; buvid3=abc; buvid4=def");
        assert Api.cookies("https://api.bilibili.com/",issued).equals(issued);
        TreeMap<String,String> p=new TreeMap<>();
        p.put("keyword","动画 1.2,C++!");
        p.put("w_rid","old");
        p.put("z","9");
        assert Api.sign(p,100,"test").startsWith("keyword=%E5%8A%A8%E7%94%BB%201.2%2CC%2B%2B&wts=100&z=9&w_rid=");
        byte[] pgc = Api.response("https://api.bilibili.com/pgc/player/web/playurl",
            "{code:0,result:{video_info:{quality:80},play_view_business_info:{user_status:{watch_progress:{current_watch_progress:31500}}}}}");
        JSONObject video = new JSONObject(new String(pgc,StandardCharsets.UTF_8)).getJSONObject("result");
        assert video.getLong("last_play_time")==31500 && video.getInt("quality")==80;
        JSONObject space=adapt("/x/space/arc/list","{list:{vlist:[{aid:12,length:'1:02:03',play:123,author:'A'}]},page:{pn:2,ps:20,count:41}}");
        assert space.getBoolean("has_more");
        assert space.getJSONArray("archives").getJSONObject(0).getInt("duration")==3723;
        JSONObject follow=adapt(Api.FOLLOW,"{up_list:{items:[{mid:123,uname:'UP'}]}}");
        assert follow.getJSONArray("items").getJSONObject(0).getJSONObject("user_profile").getJSONObject("info").getString("uid").equals("123");
        JSONObject feed=adapt(Api.FEED,"{items:[{modules:{module_author:{name:'UP'},module_dynamic:{major:{archive:{aid:'42',duration_text:'02:03',cover:'image'}}}}}],offset:'888'}");
        assert feed.getJSONArray("items").getJSONObject(0).getInt("duration")==123;
        assert feed.getString("offset").equals("888");
        for (String path : new String[]{"/x/web-interface/archive/like","/x/web-interface/coin/add","/x/v3/fav/resource/deal","/x/relation/modify","/x/click-interface/web/heartbeat","/pgc/web/follow/add","/pgc/web/follow/del","/x/web-interface/archive/like/triple"}) {
            String url="https://api.bilibili.com"+path+"?bvid=BV1xx411c7mD";
            assert Api.rewrite(url).equals(url);
            assert !Api.adapt(url);
        }
        System.out.println("PASS WBI encoding, archive paging, follow profiles, dynamic cards, unchanged write routes");
    }
}
