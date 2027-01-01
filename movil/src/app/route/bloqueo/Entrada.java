package app.route.bloqueo;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.widget.Toast;
import java.util.List;

/** Recibe el aviso de Route y se va sin enseñar nada: al momento vuelves a tener Route delante. */
public final class Entrada extends Activity {
    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        Uri u = getIntent().getData();
        if (u != null && "routebloqueo".equals(u.getScheme())) recibir(u);
        finish();
    }

    private void recibir(Uri u) {
        if ("fin".equals(u.getHost())) Plan.borrar(this);
        else if ("foco".equals(u.getHost())) {
            List<long[]> l = Plan.leer(u.getQueryParameter("b"), System.currentTimeMillis());
            Plan.guardar(this, l, Plan.leerApps(u.getQueryParameter("a")));
            if (Vigia.yo == null && !l.isEmpty()) {
                Toast.makeText(this, "Route Bloqueo no tiene el permiso de accesibilidad", Toast.LENGTH_LONG).show();
                startActivity(new Intent(this, Inicio.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
            }
        }
        if (Vigia.yo != null) Vigia.yo.cambio();
    }
}
