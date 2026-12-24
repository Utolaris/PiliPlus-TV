package tv.piliplus;

import android.view.View;
import android.view.animation.DecelerateInterpolator;

public final class Motion {
    public static void episodes(android.app.Dialog dialog, View content) {
        android.view.Window window = dialog.getWindow();
        int width = Math.round(content.getResources().getDisplayMetrics().widthPixels * .42f);
        window.setGravity(android.view.Gravity.RIGHT | android.view.Gravity.CENTER_VERTICAL);
        window.setBackgroundDrawable(new android.graphics.drawable.ColorDrawable(0));
        window.setWindowAnimations(0);
        window.setDimAmount(.27f);
        int gap = content.getResources().getDimensionPixelSize(
            content.getResources().getIdentifier("px24","dimen",content.getContext().getPackageName()));
        android.view.WindowManager.LayoutParams params = window.getAttributes();
        params.x = gap;
        params.width = width;
        params.height = content.getResources().getDisplayMetrics().heightPixels - 2 * gap;
        window.setAttributes(params);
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
    public static void panel(View list) {
        float unit = list.getResources().getDisplayMetrics().widthPixels/1920f;
        list.setBackgroundResource(list.getResources().getIdentifier(
            "pili_surface","drawable",list.getContext().getPackageName()));
        followFocus(list);
        int gap = Math.round(22*unit);
        list.setPadding(gap, gap, gap, gap);
        ((android.view.ViewGroup) list).setClipToPadding(true);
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
