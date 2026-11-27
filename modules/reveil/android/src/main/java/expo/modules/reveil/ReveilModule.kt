package expo.modules.reveil

import android.content.Context
import android.content.Intent
import android.net.Uri
import android.provider.Settings
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/**
 * Le pont entre le JavaScript et la fenêtre de question ([FenetreQuestion]),
 * qui s'affiche par-dessus l'app en cours et y reste jusqu'à la réponse.
 */
class ReveilModule : Module() {
  private val contexte: Context
    get() = requireNotNull(appContext.reactContext) { "Contexte Android indisponible" }

  override fun definition() = ModuleDefinition {
    Name("Reveil")

    // `jeton` et `base` : de quoi envoyer la réponse à l'API sans passer par l'app.
    Function("afficher") { donnees: String, jeton: String, base: String ->
      FenetreQuestion.afficher(contexte.applicationContext, donnees, jeton, base)
    }

    Function("fermer") { FenetreQuestion.fermer() }

    Function("peutSuperposer") { Settings.canDrawOverlays(contexte) }

    Function("ouvrirReglageSuperposition") {
      contexte.startActivity(
        Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:${contexte.packageName}"))
          .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
      )
    }
  }
}
