package tv.piliplus;

import android.app.Activity;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Rect;
import android.graphics.drawable.GradientDrawable;
import android.view.View;
import android.view.ViewGroup;
import android.view.animation.DecelerateInterpolator;
import android.widget.ImageView;
import java.lang.ref.WeakReference;

/** Keep the selected cover on screen while the player creates its surface. */
public final class Motion implements Runnable {
    private static WeakReference<Motion> current = new WeakReference<>(null);
    public static void episodes(android.app.Dialog dialog, View content) {
        android.view.Window window = dialog.getWindow();
        int width = Math.round(content.getResources().getDisplayMetrics().widthPixels * .42f);
        window.setGravity(android.view.Gravity.RIGHT | android.view.Gravity.CENTER_VERTICAL);
        window.setBackgroundDrawable(new android.graphics.drawable.ColorDrawable(0));
        window.setWindowAnimations(0);
        window.setDimAmount(.27f);
        window.setLayout(width, ViewGroup.LayoutParams.MATCH_PARENT);
        content.setTranslationX(width);
        content.animate().translationX(0).setInterpolator(ease).setDuration(245).start();
        followFocus(content.findViewById(0x7f0a0225));
    }

    private static void followFocus(final View list) {
        final android.view.ViewTreeObserver.OnGlobalFocusChangeListener listener =
            new android.view.ViewTreeObserver.OnGlobalFocusChangeListener() {
                public void onGlobalFocusChanged(View old, View next) {
                    if (old == null || old.getParent() != list) return;
                    old.animate().cancel();
                    old.setTranslationY(0);
                    if (next == null || next.getParent() != list || next == old) return;
                    float dy = old.getTop() - next.getTop();
                    float limit = next.getHeight() * .32f;
                    next.setTranslationY(Math.max(-limit, Math.min(limit, dy)));
                    next.animate().translationY(0).setDuration(165).setInterpolator(ease).start();
                }
            };
        list.addOnAttachStateChangeListener(new View.OnAttachStateChangeListener() {
            public void onViewAttachedToWindow(View v) {
                v.getViewTreeObserver().addOnGlobalFocusChangeListener(listener);
            }
            public void onViewDetachedFromWindow(View v) {
                v.getViewTreeObserver().removeOnGlobalFocusChangeListener(listener);
            }
        });
        if (list.isAttachedToWindow()) list.getViewTreeObserver().addOnGlobalFocusChangeListener(listener);
    }

    private static final DecelerateInterpolator ease = new DecelerateInterpolator(1.6f);
    private final ViewGroup root;
    private final ImageView preview;
    private boolean ending;

    private Motion(ViewGroup root, ImageView source, Bitmap bitmap) {
        this.root = root;
        preview = new ImageView(root.getContext());
        preview.setImageBitmap(bitmap);
        preview.setScaleType(ImageView.ScaleType.CENTER_CROP);
        preview.setBackgroundColor(0xff10131b);
        preview.setColorFilter(0x59050810);
        int w = root.getWidth(), h = root.getHeight();
        preview.layout(0,0,w,h);
        root.getOverlay().add(preview);
        if (source != null) {
            Rect r = new Rect();
            source.getGlobalVisibleRect(r);
            float scale = Math.min(1f, (float)r.width()/w);
            preview.setScaleX(scale);
            preview.setScaleY(scale);
            preview.setTranslationX(r.centerX()-w/2f);
            preview.setTranslationY(r.centerY()-h/2f);
        } else {
            preview.setAlpha(0f);
        }
        preview.animate().alpha(1).translationX(0).translationY(0).scaleX(1).scaleY(1)
            .setInterpolator(ease).setDuration(225).start();
        root.postDelayed(this,source == null ? 240 : 1250);
    }

    public static void begin(Activity activity) {
        clear();
        ViewGroup root = (ViewGroup)activity.getWindow().getDecorView();
        if (root.getWidth()==0 || root.getHeight()==0) return;
        View focused = activity.getCurrentFocus();
        View target = focused == null ? null : focused.findViewById(0x7f0a017c);
        ImageView cover = target instanceof ImageView ? (ImageView)target : null;
        Bitmap bitmap = null;
        if (cover != null && cover.getWidth()>0 && cover.getHeight()>0 && cover.getDrawable()!=null) {
            // Bound the copy to a thumbnail; never retain a Glide-owned bitmap.
            int w = Math.min(480,cover.getWidth()), h = Math.min(480,Math.max(1,w*cover.getHeight()/cover.getWidth()));
            bitmap = Bitmap.createBitmap(w,h,Bitmap.Config.ARGB_8888);
            Canvas canvas = new Canvas(bitmap);
            canvas.scale((float)w/cover.getWidth(),(float)h/cover.getHeight());
            try { cover.draw(canvas); }
            catch (IllegalArgumentException hardwareBitmap) { bitmap=null; }
        }
        current = new WeakReference<>(new Motion(root,bitmap==null ? null : cover,bitmap));
    }

    public static void firstFrame() {
        Motion motion = current.get();
        if (motion!=null) motion.run();
    }

    public static void clear() {
        Motion motion = current.get();
        if (motion!=null) motion.dispose();
    }

    private void dispose() {
        root.removeCallbacks(this);
        preview.animate().cancel();
        root.getOverlay().remove(preview);
        preview.setImageDrawable(null);
        if (current.get()==this) current.clear();
    }

    @Override public void run() {
        if (ending) return;
        ending=true;
        root.removeCallbacks(this);
        preview.animate().alpha(0).setDuration(145).setInterpolator(ease)
            .withEndAction(new Runnable(){ public void run() { dispose(); }}).start();
    }

    public static void panel(View list) {
        float unit = list.getResources().getDisplayMetrics().widthPixels/1920f;
        GradientDrawable surface = new GradientDrawable();
        surface.setColor(0xfa151923);
        surface.setStroke(Math.max(1,Math.round(unit*2)),0x334e617d);
        surface.setCornerRadius(unit*42);
        list.setBackground(surface);
        followFocus(list);
        int gap = Math.round(22*unit);
        list.setPadding(gap,0,gap,gap);
        list.setVerticalScrollBarEnabled(false);
        list.setOverScrollMode(View.OVER_SCROLL_NEVER);
    }

    public static void drawer(View panel, boolean opening) {
        panel.animate().setListener(null).cancel();
        panel.animate().setDuration(opening ? 205 : 150).setInterpolator(ease);
        if (opening) panel.setTranslationX(panel.getResources().getDisplayMetrics().widthPixels*.06f);
        View clock=panel.getRootView().findViewById(0x7f0a02a4);
        if (clock!=null) clock.setAlpha(opening ? 0 : 1);
    }

    public static void mark(View check) {
        View row = (View)check.getParent();
        row.setSelected(check.getVisibility()==View.VISIBLE);
    }
}
