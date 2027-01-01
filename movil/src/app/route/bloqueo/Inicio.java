package app.route.bloqueo;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ComponentName;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.PowerManager;
import android.provider.Settings;
import android.text.format.DateFormat;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.widget.BaseAdapter;
import android.widget.CheckBox;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ListView;
import android.widget.TextView;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Date;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/** Los permisos que faltan, una prueba de un minuto y la lista de lo que sigue abierto. */
public final class Inicio extends Activity {
    private static final class App {
        final String paquete;
        final String nombre;
        final ResolveInfo r;

        App(String paquete, String nombre, ResolveInfo r) {
            this.paquete = paquete;
            this.nombre = nombre;
            this.r = r;
        }
    }

    private final List<App> apps = new ArrayList<>();
    private Set<String> tuyas;
    private LinearLayout arriba;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        cargarApps();
        arriba = new LinearLayout(this);
        arriba.setOrientation(LinearLayout.VERTICAL);
        arriba.setPadding(0, Pinta.dp(this, 16), 0, Pinta.dp(this, 8));
        ListView l = new ListView(this);
        l.setFitsSystemWindows(true);
        l.setBackgroundColor(Pinta.FONDO);
        l.setDivider(null);
        l.setVerticalScrollBarEnabled(false);
        l.addHeaderView(arriba, null, false);
        l.setAdapter(new Lista());
        LinearLayout marco = new LinearLayout(this);
        marco.setBackgroundColor(Pinta.FONDO);
        marco.setPadding(Pinta.dp(this, 20), 0, Pinta.dp(this, 20), 0);
        marco.addView(l, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        setContentView(marco);
    }

    @Override
    protected void onResume() {
        super.onResume();
        pintar();
    }

    private void cargarApps() {
        tuyas = Plan.tuyas(this);
        PackageManager pm = getPackageManager();
        Set<String> vistas = new HashSet<>();
        vistas.add(getPackageName());
        for (ResolveInfo r : pm.queryIntentActivities(new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER), 0)) {
            if (vistas.add(r.activityInfo.packageName)) apps.add(new App(r.activityInfo.packageName, r.loadLabel(pm).toString(), r));
        }
        Collections.sort(apps, (a, b) -> {
            boolean x = tuyas.contains(a.paquete);
            boolean y = tuyas.contains(b.paquete);
            return x == y ? a.nombre.compareToIgnoreCase(b.nombre) : x ? -1 : 1;
        });
    }

    // ---------- arriba: estado y permisos ----------
    private void pintar() {
        arriba.removeAllViews();
        long[] t = Plan.tramo(this, System.currentTimeMillis());
        boolean listo = Vigia.yo != null;
        arriba.addView(Pinta.texto(this, "Route Bloqueo", 26, Pinta.CLARO, true));
        arriba.addView(Pinta.texto(this, !listo ? "Falta un permiso para que funcione." : t == null ? "Todo listo. Se cierra solo cuando empieces un foco en Route." : "Cerrado hasta las " + DateFormat.getTimeFormat(this).format(new Date(t[1])) + ".", 16, Pinta.GRIS, false), Pinta.debajo(this, 6));
        if (!listo) {
            paso("Permiso de accesibilidad", "Sirve para saber qué app tienes delante. No lee lo que hay en la pantalla y esta app no tiene internet.", "Abrir Accesibilidad", new Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS));
            paso("¿Sale en gris?", "Android lo tapa en las apps que no vienen de Play. Intenta activarlo una vez y luego, en la información de la app, toca los tres puntos y «Permitir ajustes restringidos».", "Información de la app", ficha());
        }
        PowerManager p = (PowerManager) getSystemService(POWER_SERVICE);
        if (p != null && !p.isIgnoringBatteryOptimizations(getPackageName())) paso("Batería", "Déjala «Sin restricciones»: si no, el móvil la duerme a mitad de un foco.", "Abrir su batería", ficha());
        if ("xiaomi".equalsIgnoreCase(Build.MANUFACTURER)) {
            Intent i = new Intent().setComponent(new ComponentName("com.miui.securitycenter", "com.miui.permcenter.autostart.AutoStartManagementActivity"));
            paso("Inicio automático", "En Xiaomi, actívalo para que siga funcionando al reiniciar. En «Otros permisos», deja también que abra ventanas en segundo plano: así el botón «Volver a Route» va directo.", "Abrir inicio automático", i);
        }
        if (listo && t == null) {
            arriba.addView(Pinta.boton(this, "Probar un minuto", true, v -> {
                long ahora = System.currentTimeMillis();
                List<long[]> l = new ArrayList<>();
                l.add(new long[] {ahora, ahora + Plan.MINUTO});
                Plan.guardar(this, l, new HashSet<>());
                if (Vigia.yo != null) Vigia.yo.cambio();
                pintar();
            }), Pinta.debajo(this, 20));
            arriba.addView(Pinta.texto(this, "Abre cualquier otra app y verás el telón.", 14, Pinta.GRIS, false), Pinta.debajo(this, 8));
        }
        arriba.addView(Pinta.texto(this, "Siempre abiertas", 18, Pinta.CLARO, true), Pinta.debajo(this, 30));
        arriba.addView(Pinta.texto(this, "Además de estas, se abre lo que hayas dejado abierto en Route. El teléfono, el reloj, los ajustes y el teclado no se cierran nunca.", 14, Pinta.GRIS, false), Pinta.debajo(this, 4));
    }

    private Intent ficha() {
        return new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getPackageName()));
    }

    private void paso(String titulo, String porque, String boton, Intent i) {
        arriba.addView(Pinta.texto(this, titulo, 17, Pinta.CLARO, true), Pinta.debajo(this, 24));
        arriba.addView(Pinta.texto(this, porque, 14, Pinta.GRIS, false), Pinta.debajo(this, 4));
        arriba.addView(Pinta.boton(this, boton, false, v -> {
            try {
                startActivity(i);
            } catch (ActivityNotFoundException | SecurityException x) {
                startActivity(ficha());
            }
        }), Pinta.debajo(this, 12));
    }

    // ---------- la lista ----------
    private final class Lista extends BaseAdapter {
        @Override
        public int getCount() {
            return apps.size();
        }

        @Override
        public Object getItem(int i) {
            return apps.get(i);
        }

        @Override
        public long getItemId(int i) {
            return i;
        }

        @Override
        public View getView(int i, View v, ViewGroup g) {
            App a = apps.get(i);
            LinearLayout f = new LinearLayout(Inicio.this);
            f.setGravity(Gravity.CENTER_VERTICAL);
            f.setMinimumHeight(Pinta.dp(Inicio.this, 60));
            ImageView m = new ImageView(Inicio.this);
            m.setImageDrawable(a.r.loadIcon(getPackageManager()));
            TextView t = Pinta.texto(Inicio.this, a.nombre, 16, Pinta.CLARO, false);
            t.setPadding(Pinta.dp(Inicio.this, 14), 0, Pinta.dp(Inicio.this, 14), 0);
            CheckBox c = new CheckBox(Inicio.this);
            c.setChecked(tuyas.contains(a.paquete));
            c.setClickable(false);
            c.setFocusable(false);
            f.addView(m, new LinearLayout.LayoutParams(Pinta.dp(Inicio.this, 36), Pinta.dp(Inicio.this, 36)));
            f.addView(t, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1));
            f.addView(c);
            f.setOnClickListener(x -> {
                boolean si = !tuyas.contains(a.paquete);
                Plan.marcar(Inicio.this, a.paquete, si);
                tuyas = Plan.tuyas(Inicio.this);
                c.setChecked(si);
            });
            return f;
        }
    }
}
