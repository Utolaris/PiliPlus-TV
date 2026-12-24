package tv.piliplus;

import androidx.recyclerview.widget.E;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;

public final class Rows {
    // Only public trending terms are shared across screens. Never cache search
    // history, suggestions, or account-specific feeds here.
    public static List<?> trending;

    public static void remember(List<?> words) {
        trending = new ArrayList<>(words);
    }

    public static void inserted(E adapter, int start, int total) {
        if (total > start) adapter.notifyItemRangeInserted(start, total - start);
    }

    // Publish the final data before dispatch. Update existing slots with a
    // payload so RecyclerView reuses focused holders rather than crossfading.
    public static <T> void replace(E adapter, ArrayList<T> rows, List<T> next) {
        if (rows == next) return;
        int oldSize = rows.size(), size = next.size();
        int common = Math.min(size, oldSize);
        int first = 0;
        while (first < common && Objects.equals(rows.get(first), next.get(first))) first++;
        int end = common;
        while (end > first && Objects.equals(rows.get(end-1), next.get(end-1))) end--;
        for (int i = first; i < end; i++) rows.set(i, next.get(i));
        if (size < oldSize) rows.subList(size, oldSize).clear();
        if (size > oldSize) rows.addAll(next.subList(oldSize, size));
        if (end > first) adapter.notifyItemRangeChanged(first, end-first, Boolean.TRUE);
        if (size < oldSize) adapter.notifyItemRangeRemoved(size, oldSize-size);
        inserted(adapter, oldSize, size);
    }
}
