package tv.piliplus;

import androidx.recyclerview.widget.E;
import java.util.ArrayList;
import java.util.Arrays;

public final class RowsContract extends E {
    private final ArrayList<String> events = new ArrayList<>();
    public void notifyItemRangeInserted(int start,int count){events.add("+"+start+":"+count);}
    public void notifyItemRangeRemoved(int start,int count){events.add("-"+start+":"+count);}
    public void notifyItemRangeChanged(int start,int count,Object payload){
        assert payload!=null;
        events.add("="+start+":"+count);
    }
    private void check(String... expected){
        assert events.equals(Arrays.asList(expected)):events;
        events.clear();
    }
    public static void main(String[] args){
        RowsContract adapter = new RowsContract();
        ArrayList<String> data = new ArrayList<>();
        Rows.replace(adapter,data,Arrays.asList("a","b","c"));
        adapter.check("+0:3");
        Rows.replace(adapter,data,Arrays.asList("a","b","c"));
        adapter.check();
        Rows.replace(adapter,data,Arrays.asList("a","x","c","d"));
        adapter.check("=1:1","+3:1");
        Rows.replace(adapter,data,Arrays.asList("a","x"));
        adapter.check("-2:2");
        assert data.equals(Arrays.asList("a","x"));
        Rows.inserted(adapter,20,30);
        Rows.inserted(adapter,30,30);
        adapter.check("+20:10");
    }
}
