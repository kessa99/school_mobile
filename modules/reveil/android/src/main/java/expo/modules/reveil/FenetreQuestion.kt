package expo.modules.reveil

import android.annotation.SuppressLint
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Path
import android.graphics.PixelFormat
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.media.AudioAttributes
import android.media.RingtoneManager
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import android.text.InputType
import android.util.TypedValue
import android.view.Gravity
import android.view.KeyEvent
import android.view.MotionEvent
import android.view.View
import android.view.ViewGroup
import android.view.WindowManager
import android.view.inputmethod.InputMethodManager
import android.widget.EditText
import android.widget.FrameLayout
import android.widget.GridLayout
import android.widget.LinearLayout
import android.widget.TextView
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL

/**
 * La question, par-dessus l'app en cours — maquette Claude Design « Réveil des
 * questions », planches Android.
 *
 * Elle descend en haut de l'écran, se répond sur place (un choix, ou quelques
 * mots), et reste affichée tant qu'il n'y a pas de réponse : pas de bouton
 * pour l'écarter avant. Le verdict s'affiche dans la même fenêtre, puis
 * « Fermer ». Les touches hors de la fenêtre vont à l'app du dessous.
 *
 * Sans l'autorisation « Afficher par-dessus les autres applis », la question
 * part en notification classique : l'élève la reçoit quand même.
 */
@SuppressLint("StaticFieldLeak") // Le contexte retenu est celui de l'application.
object FenetreQuestion {
  private val principal = Handler(Looper.getMainLooper())
  private var racine: View? = null
  private var gestionnaire: WindowManager? = null
  private var parametres: WindowManager.LayoutParams? = null

  // Les couleurs de la maquette (thème clair de la charte Éclipse).
  private val ENCRE = Color.parseColor("#16141F")
  private val DOUX = Color.parseColor("#5E5868")
  private val DISCRET = Color.parseColor("#7A7484")
  private val FOND = Color.parseColor("#FBF8F3")
  private val TRAIT = Color.parseColor("#E4DED3")
  private val ECLAT = Color.parseColor("#FF5A2C")
  private val PRET = Color.parseColor("#0E7C55")
  private val PRET_FOND = Color.parseColor("#E6F5EF")
  private val ECHEC = Color.parseColor("#D92D20")
  private val ECHEC_FOND = Color.parseColor("#FDECEA")
  private val EFFACE = Color.parseColor("#A29DAE")

  fun afficher(contexte: Context, donnees: String, jeton: String, base: String) {
    principal.post {
      val json = runCatching { JSONObject(donnees) }.getOrNull() ?: return@post
      if (!Settings.canDrawOverlays(contexte)) {
        notifierSansFenetre(contexte, json)
        return@post
      }
      retirer()
      montrer(contexte, json, jeton, base)
    }
  }

  fun fermer() {
    principal.post { retirer() }
  }

  private fun retirer() {
    val vue = racine ?: return
    runCatching { gestionnaire?.removeView(vue) }
    racine = null
    parametres = null
  }

  // ------------------------------------------------------------------ fenêtre

  private fun montrer(contexte: Context, json: JSONObject, jeton: String, base: String) {
    val wm = contexte.getSystemService(Context.WINDOW_SERVICE) as WindowManager
    gestionnaire = wm
    val dp = { valeur: Int -> (valeur * contexte.resources.displayMetrics.density).toInt() }

    val flashcardId = json.optString("flashcard_id")
    val choix = json.optJSONArray("choix")?.let { tableau -> List(tableau.length()) { tableau.optString(it) } }

    // Le cadre : une marge autour de la carte, pour son ombre.
    val cadre = object : FrameLayout(contexte) {
      override fun dispatchKeyEvent(event: KeyEvent): Boolean {
        // Retour pendant la saisie : on rend le clavier et la main à l'app du dessous.
        if (event.keyCode == KeyEvent.KEYCODE_BACK && event.action == KeyEvent.ACTION_UP) {
          rendreLaMain(contexte)
          return true
        }
        return super.dispatchKeyEvent(event)
      }
    }
    cadre.setPadding(dp(10), dp(8), dp(10), dp(16))

    val carte = LinearLayout(contexte).apply {
      orientation = LinearLayout.VERTICAL
      setPadding(dp(16), dp(16), dp(16), dp(16))
      background = arrondi(Color.WHITE, dp(26).toFloat())
      elevation = dp(12).toFloat()
    }
    cadre.addView(carte, FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT))

    // En-tête : l'éclipse, l'app et le cours.
    val entete = LinearLayout(contexte).apply {
      orientation = LinearLayout.HORIZONTAL
      gravity = Gravity.CENTER_VERTICAL
    }
    val icone = FrameLayout(contexte).apply {
      background = arrondi(FOND, dp(7).toFloat())
      addView(Eclipse(contexte), FrameLayout.LayoutParams(dp(17), dp(17), Gravity.CENTER))
    }
    entete.addView(icone, LinearLayout.LayoutParams(dp(24), dp(24)))
    val cours = json.optString("titre_document")
    entete.addView(
      texte(contexte, if (cours.isNotEmpty()) "Mes révisions · $cours" else "Mes révisions", 13f, DOUX),
      LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f).apply { marginStart = dp(8) },
    )
    carte.addView(entete)

    carte.addView(
      texte(contexte, json.optString("enonce"), 17f, ENCRE, gras = true).apply { setLineSpacing(0f, 1.15f) },
      marges(dp, haut = 12),
    )

    val statut = texte(contexte, "Reste affichée jusqu'à ta réponse.", 12f, DISCRET)
    val verdict = texte(contexte, "", 15f, ENCRE, gras = true).apply { visibility = View.GONE }
    val detail = texte(contexte, "", 14f, DOUX).apply {
      visibility = View.GONE
      setLineSpacing(0f, 1.2f)
    }
    val boutonFermer = texte(contexte, "Fermer", 15f, FOND, gras = true).apply {
      gravity = Gravity.CENTER
      minHeight = dp(46)
      background = arrondi(ENCRE, dp(14).toFloat())
      visibility = View.GONE
      isClickable = true
      setOnClickListener { retirer() }
    }

    val boutons = mutableListOf<TextView>()
    var champ: EditText? = null
    var envoyer: View? = null

    fun afficherVerdict(reponse: JSONObject, choisi: Int?) {
      val juste = reponse.optBoolean("est_correcte")
      val attendue = reponse.optString("reponse_attendue").takeIf { !reponse.isNull("reponse_attendue") }
      boutons.forEachIndexed { index, bouton ->
        when {
          index == choisi -> styleChoix(bouton, dp, if (juste) PRET else ECHEC, if (juste) PRET_FOND else ECHEC_FOND, if (juste) PRET else ECHEC)
          !juste && bouton.text == attendue -> styleChoix(bouton, dp, PRET, Color.WHITE, PRET, tirets = true)
          else -> styleChoix(bouton, dp, Color.parseColor("#EFE9DF"), Color.WHITE, EFFACE)
        }
      }
      verdict.text = if (juste) "C'est juste." else "Pas tout à fait."
      verdict.setTextColor(if (juste) PRET else ECHEC)
      val jours = reponse.optInt("revient_dans_jours", 1)
      val feedback = reponse.optString("feedback").takeIf { !reponse.isNull("feedback") && it.isNotBlank() }
      detail.text = if (juste) {
        "Elle revient dans $jours jour${if (jours > 1) "s" else ""}."
      } else {
        listOfNotNull(attendue?.let { "La réponse : $it." }, feedback, "Elle revient vite, pour que ça rentre.").joinToString(" ")
      }
      verdict.visibility = View.VISIBLE
      detail.visibility = View.VISIBLE
      statut.visibility = View.GONE
      boutonFermer.visibility = View.VISIBLE
      champ?.isEnabled = false
      envoyer?.isEnabled = false
      rendreLaMain(contexte)
    }

    fun envoyerReponse(corps: JSONObject, choisi: Int?) {
      boutons.forEach { it.isEnabled = false }
      champ?.isEnabled = false
      envoyer?.isEnabled = false
      statut.text = if (choisi == null) "Je corrige…" else "Un instant…"
      statut.setTextColor(DISCRET)
      Thread {
        val resultat = poster("$base/revision/$flashcardId/reponse", corps, jeton)
        principal.post {
          when {
            resultat.ok && resultat.donnees != null -> afficherVerdict(resultat.donnees, choisi)
            resultat.statut == 409 -> {
              statut.text = "Tu as déjà répondu à cette question."
              boutonFermer.visibility = View.VISIBLE
            }
            else -> {
              statut.text = resultat.message ?: "La réponse n'est pas partie. Réessaie."
              statut.setTextColor(ECHEC)
              boutons.forEach { it.isEnabled = true }
              champ?.isEnabled = true
              envoyer?.isEnabled = true
            }
          }
        }
      }.start()
    }

    if (choix != null && choix.isNotEmpty()) {
      // Un QCM : les choix en grille de deux, qu'on touche pour répondre.
      val grille = GridLayout(contexte).apply { columnCount = 2 }
      choix.forEachIndexed { index, libelle ->
        val bouton = texte(contexte, libelle, 16f, ENCRE, gras = true).apply {
          gravity = Gravity.CENTER
          minHeight = dp(48)
          setPadding(dp(8), dp(8), dp(8), dp(8))
          isClickable = true
          setOnClickListener { envoyerReponse(JSONObject().put("choix", index), index) }
        }
        styleChoix(bouton, dp, TRAIT, FOND, ENCRE)
        boutons += bouton
        grille.addView(
          bouton,
          GridLayout.LayoutParams(GridLayout.spec(index / 2, 1f), GridLayout.spec(index % 2, 1f)).apply {
            width = 0
            setMargins(dp(4), dp(4), dp(4), dp(4))
          },
        )
      }
      carte.addView(grille, marges(dp, haut = 8))
    } else {
      // Une question à rédiger : un champ et la flèche d'envoi.
      val ligne = LinearLayout(contexte).apply {
        orientation = LinearLayout.HORIZONTAL
        gravity = Gravity.BOTTOM
        setPadding(dp(14), dp(6), dp(6), dp(6))
        background = arrondi(FOND, dp(22).toFloat(), TRAIT, dp(1))
      }
      val saisie = EditText(contexte).apply {
        hint = "Réponds avec tes mots"
        setHintTextColor(DISCRET)
        setTextColor(ENCRE)
        setTextSize(TypedValue.COMPLEX_UNIT_SP, 15f)
        background = null
        inputType = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_FLAG_MULTI_LINE or InputType.TYPE_TEXT_FLAG_CAP_SENTENCES
        maxLines = 4
        setOnTouchListener { vue, evenement ->
          if (evenement.action == MotionEvent.ACTION_UP) prendreLaMain(contexte, vue)
          false
        }
      }
      val fleche = Fleche(contexte).apply {
        background = GradientDrawable().apply {
          shape = GradientDrawable.OVAL
          setColor(ECLAT)
        }
        contentDescription = "Envoyer"
        isClickable = true
        setOnClickListener {
          val reponse = saisie.text.toString().trim()
          if (reponse.isNotEmpty()) envoyerReponse(JSONObject().put("texte", reponse), null)
        }
      }
      ligne.addView(saisie, LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f))
      ligne.addView(fleche, LinearLayout.LayoutParams(dp(42), dp(42)).apply { marginStart = dp(6) })
      carte.addView(ligne, marges(dp, haut = 12))
      champ = saisie
      envoyer = fleche
    }

    carte.addView(verdict, marges(dp, haut = 12))
    carte.addView(detail, marges(dp, haut = 4))
    carte.addView(statut, marges(dp, haut = 10))
    carte.addView(boutonFermer, marges(dp, haut = 12))

    val type = if (Build.VERSION.SDK_INT >= 26) {
      WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
    } else {
      @Suppress("DEPRECATION")
      WindowManager.LayoutParams.TYPE_PHONE
    }
    val p = WindowManager.LayoutParams(
      WindowManager.LayoutParams.MATCH_PARENT,
      WindowManager.LayoutParams.WRAP_CONTENT,
      type,
      // Sans le focus, l'app du dessous garde le clavier et le bouton retour.
      WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL,
      PixelFormat.TRANSLUCENT,
    ).apply {
      gravity = Gravity.TOP
      y = hauteurBarreEtat(contexte)
      softInputMode = WindowManager.LayoutParams.SOFT_INPUT_ADJUST_NOTHING
    }

    cadre.alpha = 0f
    cadre.translationY = -dp(24).toFloat()
    wm.addView(cadre, p)
    racine = cadre
    parametres = p
    cadre.animate().alpha(1f).translationY(0f).setDuration(280).start()
    sonner(contexte)
  }

  /** L'élève touche le champ : la fenêtre prend le focus, le clavier monte. */
  private fun prendreLaMain(contexte: Context, champ: View) {
    val p = parametres ?: return
    val vue = racine ?: return
    p.flags = p.flags and WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE.inv()
    gestionnaire?.updateViewLayout(vue, p)
    champ.requestFocus()
    (contexte.getSystemService(Context.INPUT_METHOD_SERVICE) as InputMethodManager)
      .showSoftInput(champ, InputMethodManager.SHOW_IMPLICIT)
  }

  /** Le clavier redescend, et l'app du dessous retrouve le focus. */
  private fun rendreLaMain(contexte: Context) {
    val p = parametres ?: return
    val vue = racine ?: return
    (contexte.getSystemService(Context.INPUT_METHOD_SERVICE) as InputMethodManager)
      .hideSoftInputFromWindow(vue.windowToken, 0)
    p.flags = p.flags or WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE
    runCatching { gestionnaire?.updateViewLayout(vue, p) }
  }

  // --------------------------------------------------------------- envoi

  private class Resultat(val ok: Boolean, val statut: Int, val donnees: JSONObject?, val message: String?)

  private fun poster(adresse: String, corps: JSONObject, jeton: String): Resultat =
    try {
      val connexion = (URL(adresse).openConnection() as HttpURLConnection).apply {
        requestMethod = "POST"
        connectTimeout = 15_000
        readTimeout = 60_000 // une réponse rédigée passe par le correcteur
        doOutput = true
        setRequestProperty("Content-Type", "application/json")
        setRequestProperty("Accept", "application/json")
        setRequestProperty("X-Client", "mobile")
        setRequestProperty("Authorization", "Bearer $jeton")
      }
      connexion.outputStream.use { it.write(corps.toString().toByteArray()) }
      val statut = connexion.responseCode
      val flux = if (statut in 200..299) connexion.inputStream else connexion.errorStream
      val texte = flux?.bufferedReader()?.use { it.readText() }.orEmpty()
      val enveloppe = runCatching { JSONObject(texte) }.getOrNull()
      Resultat(
        ok = statut in 200..299 && enveloppe?.optBoolean("success") == true,
        statut = statut,
        donnees = enveloppe?.optJSONObject("data"),
        message = enveloppe?.optString("message")?.takeIf { it.isNotBlank() && it != "null" },
      )
    } catch (exception: Exception) {
      Resultat(false, 0, null, "Impossible de joindre le serveur. Vérifie ta connexion et réessaie.")
    }

  // ------------------------------------------------------- sans autorisation

  private const val CANAL = "questions"
  private const val NOTIFICATION = 4242

  private fun notifierSansFenetre(contexte: Context, json: JSONObject) {
    val nm = contexte.getSystemService(NotificationManager::class.java)
    if (Build.VERSION.SDK_INT >= 26 && nm.getNotificationChannel(CANAL) == null) {
      nm.createNotificationChannel(NotificationChannel(CANAL, "Questions", NotificationManager.IMPORTANCE_HIGH))
    }
    val ouverture = contexte.packageManager.getLaunchIntentForPackage(contexte.packageName)?.let {
      PendingIntent.getActivity(contexte, NOTIFICATION, it, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
    }
    val notification = NotificationCompat.Builder(contexte, CANAL)
      .setSmallIcon(contexte.applicationInfo.icon)
      .setContentTitle(json.optString("titre", "Une question t'attend"))
      .setContentText(json.optString("enonce"))
      .setPriority(NotificationCompat.PRIORITY_HIGH)
      .setContentIntent(ouverture)
      .setAutoCancel(true)
      .build()
    runCatching { NotificationManagerCompat.from(contexte).notify(NOTIFICATION, notification) }
  }

  // ------------------------------------------------------------------ dessin

  private fun sonner(contexte: Context) {
    runCatching {
      RingtoneManager.getRingtone(contexte, RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION))?.apply {
        audioAttributes = AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_NOTIFICATION).build()
        play()
      }
    }
  }

  private fun hauteurBarreEtat(contexte: Context): Int {
    val id = contexte.resources.getIdentifier("status_bar_height", "dimen", "android")
    return if (id > 0) contexte.resources.getDimensionPixelSize(id) else 0
  }

  private fun texte(contexte: Context, valeur: String, taille: Float, couleur: Int, gras: Boolean = false) =
    TextView(contexte).apply {
      text = valeur
      setTextSize(TypedValue.COMPLEX_UNIT_SP, taille)
      setTextColor(couleur)
      if (gras) typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
    }

  private fun marges(dp: (Int) -> Int, haut: Int) =
    LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply {
      topMargin = dp(haut)
    }

  private fun arrondi(couleur: Int, rayon: Float, bord: Int? = null, epaisseur: Int = 0) =
    GradientDrawable().apply {
      setColor(couleur)
      cornerRadius = rayon
      if (bord != null) setStroke(epaisseur, bord)
    }

  private fun styleChoix(bouton: TextView, dp: (Int) -> Int, bord: Int, fond: Int, encre: Int, tirets: Boolean = false) {
    bouton.background = GradientDrawable().apply {
      setColor(fond)
      cornerRadius = dp(14).toFloat()
      if (tirets) setStroke(dp(1), bord, dp(5).toFloat(), dp(4).toFloat()) else setStroke(dp(1), bord)
    }
    bouton.setTextColor(encre)
  }

  /** Le croissant de l'éclipse, réduit à l'icône. */
  private class Eclipse(contexte: Context) : View(contexte) {
    private val pinceau = Paint(Paint.ANTI_ALIAS_FLAG)
    override fun onDraw(canvas: Canvas) {
      val echelle = width / 120f
      canvas.save()
      canvas.translate(width / 2f, height / 2f)
      canvas.scale(echelle, echelle)
      pinceau.color = Color.parseColor("#FF5A2C")
      canvas.drawCircle(0f, 0f, 36f, pinceau)
      pinceau.color = Color.parseColor("#FBF8F3")
      canvas.drawCircle(23f, -17f, 29f, pinceau)
      canvas.restore()
    }
  }

  /** La flèche d'envoi, blanche sur le rond orange. */
  private class Fleche(contexte: Context) : View(contexte) {
    private val pinceau = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      color = Color.WHITE
      style = Paint.Style.STROKE
      strokeCap = Paint.Cap.ROUND
      strokeJoin = Paint.Join.ROUND
    }
    override fun onDraw(canvas: Canvas) {
      val c = width / 24f
      pinceau.strokeWidth = 2.4f * c
      val trace = Path().apply {
        moveTo(12 * c, 17 * c)
        lineTo(12 * c, 7 * c)
        moveTo(7.5f * c, 11.5f * c)
        lineTo(12 * c, 7 * c)
        lineTo(16.5f * c, 11.5f * c)
      }
      canvas.drawPath(trace, pinceau)
    }
  }
}
