// À coller dans script.google.com, connecté en contact@oskar-batiment.fr.
// Propriété du script SECRET : la même valeur que GOOGLE_SCRIPT_SECRET dans Vercel.
function doPost(e) {
  try {
    var d = JSON.parse(e.postData.contents);
    var secret = PropertiesService.getScriptProperties().getProperty('SECRET');
    if (!secret || d.secret !== secret) return reponse({ ok: false, erreur: 'refusé' });

    var rdv = CalendarApp.getCalendarsByName('RDV')[0];
    if (!rdv) return reponse({ ok: false, erreur: 'agenda RDV introuvable' });

    if (d.action === 'creer') {
      rdv.createEvent(d.titre, new Date(d.debut), new Date(d.fin), { description: d.description });
      return reponse({ ok: true });
    }

    // Plages occupées : agenda RDV et agenda principal de contact@.
    var occupe = [];
    [rdv, CalendarApp.getDefaultCalendar()].forEach(function (agenda) {
      agenda.getEvents(new Date(d.debut), new Date(d.fin)).forEach(function (ev) {
        if (ev.getTransparency() === CalendarApp.EventTransparency.TRANSPARENT) return;
        occupe.push([ev.getStartTime().getTime(), ev.getEndTime().getTime()]);
      });
    });
    return reponse({ ok: true, occupe: occupe });
  } catch (err) {
    return reponse({ ok: false, erreur: String(err) });
  }
}

function reponse(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

// À exécuter une fois dans l'éditeur pour accorder l'accès à l'agenda.
function autoriser() {
  CalendarApp.getDefaultCalendar().getName();
}
