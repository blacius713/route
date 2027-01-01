package app.route.bloqueo;

import android.content.Context;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.widget.LinearLayout;
import android.widget.TextView;

/** Los cuatro trazos que comparten el telón y los ajustes, con los colores de Route. */
final class Pinta {
    static final int FONDO = 0xFF0A0A0A;
    static final int CAJA = 0xFF161616;
    static final int LINEA = 0xFF2E2E2E;
    static final int CLARO = 0xFFF5F5F5;
    static final int GRIS = 0xFFA3A3A3;
    static final int VERDE = 0xFF3DD68C;

    private Pinta() {}

    static int dp(Context c, int n) {
        return Math.round(n * c.getResources().getDisplayMetrics().density);
    }

    static TextView texto(Context c, CharSequence t, int sp, int color, boolean fuerte) {
        TextView v = new TextView(c);
        v.setText(t);
        v.setTextSize(sp);
        v.setTextColor(color);
        v.setLineSpacing(0, 1.15f);
        if (fuerte) v.setTypeface(Typeface.DEFAULT_BOLD);
        return v;
    }

    static TextView boton(Context c, CharSequence t, boolean lleno, View.OnClickListener f) {
        TextView v = texto(c, t, 16, lleno ? FONDO : CLARO, true);
        GradientDrawable g = new GradientDrawable();
        g.setCornerRadius(dp(c, 16));
        g.setColor(lleno ? VERDE : CAJA);
        if (!lleno) g.setStroke(dp(c, 1), LINEA);
        v.setBackground(g);
        v.setGravity(Gravity.CENTER);
        v.setMinHeight(dp(c, 54));
        v.setOnClickListener(f);
        return v;
    }

    static LinearLayout.LayoutParams debajo(Context c, int hueco) {
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        p.topMargin = dp(c, hueco);
        return p;
    }
}
