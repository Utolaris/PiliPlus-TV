package tv.piliplus;

import android.graphics.Canvas;
import android.graphics.ColorFilter;
import android.graphics.Paint;
import android.graphics.PixelFormat;
import android.graphics.drawable.Drawable;
import android.view.View;
import android.view.ViewGroup;
import java.util.WeakHashMap;

/** Draw placeholders without inserting focusable rows or resizing the list. */
public final class Loading extends Drawable implements View.OnLayoutChangeListener {
    private static final WeakHashMap<View,Loading> pending = new WeakHashMap<>();
    private final Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final int columns;

    private Loading(int columns) {
        this.columns = columns;
        paint.setColor(0x28a8a8b8);
    }

    public static void show(View view, int columns) {
        if (view == null || pending.containsKey(view)) return;
        if (view instanceof ViewGroup && ((ViewGroup)view).getChildCount() > 0) return;
        Loading overlay = new Loading(columns);
        pending.put(view,overlay);
        view.addOnLayoutChangeListener(overlay);
        overlay.setBounds(0,0,view.getWidth(),view.getHeight());
        view.getOverlay().add(overlay);
    }

    public static void hide(View view) {
        Loading overlay = pending.remove(view);
        if (overlay == null) return;
        view.removeOnLayoutChangeListener(overlay);
        view.getOverlay().remove(overlay);
    }

    @Override public void onLayoutChange(View v,int l,int t,int r,int b,int ol,int ot,int or,int ob) {
        setBounds(0,0,r-l,b-t);
    }
    @Override public void draw(Canvas canvas) {
        int width=getBounds().width(), height=getBounds().height();
        if (width==0 || height==0) return;
        float cell=(float)width/columns, gap=cell*.04f;
        float step=columns==1 ? cell*.145f : cell*.86f;
        for(float y=gap; y+step*.7f<height; y+=step) {
            for(int col=0;col<columns;col++) {
                float x=col*cell+gap;
                if(columns==1) {
                    canvas.drawRoundRect(x,y,x+cell*.68f,y+step*.65f,gap,gap,paint);
                } else {
                    canvas.drawRoundRect(x,y,x+cell-2*gap,y+cell*.52f,gap,gap,paint);
                    canvas.drawRoundRect(x,y+cell*.57f,x+cell*.78f,y+cell*.63f,gap,gap,paint);
                    canvas.drawRoundRect(x,y+cell*.68f,x+cell*.42f,y+cell*.72f,gap,gap,paint);
                }
            }
        }
    }
    @Override public void setAlpha(int alpha) { paint.setAlpha(alpha); }
    @Override public void setColorFilter(ColorFilter filter) { paint.setColorFilter(filter); }
    @Override public int getOpacity() { return PixelFormat.TRANSLUCENT; }
}
