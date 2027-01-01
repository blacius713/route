package app.route.bloqueo;

import android.content.Context;
import android.content.SharedPreferences;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collection;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/** Lo que ha pedido Route: los tramos [inicio, fin] en los que solo se abre lo permitido. Vive en el móvil y en ningún sitio más. */
final class Plan {
    static final long MINUTO = 60000L;
    static final long HORA = 60 * MINUTO;
    /** Cualquier web puede poner un enlace como el de Route. Con estos topes, lo peor que consigue es un rato, y se sale manteniendo pulsado. */
    static final long TOPE_TRAMO = 3 * HORA;
    static final long TOPE_TOTAL = 5 * HORA;

    private static final Set<String> DE_SERIE = new HashSet<>(Arrays.asList("com.google.android.apps.youtube.music", "com.anthropic.claude"));

    private Plan() {}

    private static SharedPreferences caja(Context c) {
        return c.getSharedPreferences("plan", Context.MODE_PRIVATE);
    }

    private static List<long[]> partir(String s) {
        List<long[]> l = new ArrayList<>();
        if (s == null || s.length() > 600) return l;
        for (String t : s.split("_")) {
            if (t.matches("\\d{13}-\\d{13}")) l.add(new long[] {Long.parseLong(t.substring(0, 13)), Long.parseLong(t.substring(14))});
        }
        return l;
    }

    /** Lee «inicio-fin_inicio-fin», en milisegundos. Lo que ya ha pasado, lo que queda lejos y lo que se pasa del tope, fuera. */
    static List<long[]> leer(String s, long ahora) {
        List<long[]> l = new ArrayList<>();
        long total = 0;
        for (long[] t : partir(s)) {
            long ini = Math.max(t[0], ahora);
            long fin = Math.min(t[1], ini + TOPE_TRAMO);
            if (fin <= ini || ini > ahora + 12 * HORA) continue;
            total += fin - ini;
            if (total > TOPE_TOTAL) break;
            l.add(new long[] {ini, fin});
        }
        return l;
    }

    /** Paquetes de Android separados por comas: lo que Route deja abierto. */
    static Set<String> leerApps(String s) {
        Set<String> l = new HashSet<>();
        if (s == null || s.length() > 1500) return l;
        for (String p : s.split(",")) if (l.size() < 20 && p.matches("[A-Za-z][A-Za-z0-9_.]{2,90}")) l.add(p);
        return l;
    }

    static void guardar(Context c, List<long[]> l, Collection<String> deRoute) {
        StringBuilder s = new StringBuilder();
        for (long[] t : l) s.append(s.length() > 0 ? "_" : "").append(t[0]).append('-').append(t[1]);
        caja(c).edit().putString("tramos", s.toString()).putStringSet("deRoute", new HashSet<>(deRoute)).apply();
    }

    static void borrar(Context c) {
        guardar(c, new ArrayList<>(), new HashSet<>());
    }

    /** El tramo en el que estamos, o null si está todo abierto. */
    static long[] tramo(Context c, long ahora) {
        for (long[] t : partir(caja(c).getString("tramos", ""))) if (ahora >= t[0] && ahora < t[1]) return t;
        return null;
    }

    /** La próxima hora a la que hay que abrir o cerrar; 0 si no queda ninguna. */
    static long proxima(Context c, long ahora) {
        long p = 0;
        for (long[] t : partir(caja(c).getString("tramos", ""))) for (long h : t) if (h > ahora && (p == 0 || h < p)) p = h;
        return p;
    }

    /** Las que has marcado aquí. */
    static Set<String> tuyas(Context c) {
        return new HashSet<>(caja(c).getStringSet("apps", DE_SERIE));
    }

    static void marcar(Context c, String paquete, boolean si) {
        Set<String> l = tuyas(c);
        if (si) l.add(paquete);
        else l.remove(paquete);
        caja(c).edit().putStringSet("apps", l).apply();
    }

    /** Las tuyas y las que dejas abiertas en Route para este foco. */
    static Set<String> permitidas(Context c) {
        Set<String> l = tuyas(c);
        l.addAll(caja(c).getStringSet("deRoute", new HashSet<>()));
        return l;
    }
}
