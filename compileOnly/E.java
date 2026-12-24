package androidx.recyclerview.widget;

// Compile-only names in the BBLL 1.5.2 RecyclerView.Adapter ABI.
// The APK supplies the implementation; never include this class in d8.
public abstract class E {
    public abstract void notifyItemRangeInserted(int start, int count);
    public abstract void notifyItemRangeRemoved(int start, int count);
    public abstract void notifyItemRangeChanged(int start, int count, Object payload);
}
