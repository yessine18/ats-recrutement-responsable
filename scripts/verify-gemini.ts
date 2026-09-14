import fs from "node:fs";
import path from "node:path";
import { GoogleGenAI } from "@google/genai";

/**
 * Minimal environment loader so script can be executed standalone without external CLI flags
 */
function loadEnv(): void {
  const envPath = path.resolve(process.cwd(), ".env");
  if (fs.existsSync(envPath)) {
    const raw = fs.readFileSync(envPath, "utf-8");
    for (const line of raw.split("\n")) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const idx = trimmed.indexOf("=");
      if (idx > 0) {
        const key = trimmed.slice(0, idx).trim();
        let val = trimmed.slice(idx + 1).trim();
        if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
          val = val.slice(1, -1);
        }
        if (!process.env[key]) {
          process.env[key] = val;
        }
      }
    }
  }
}

/**
 * Strips any potential API key exposure from error strings
 */
function sanitize(message: string, key?: string): string {
  let sanitized = message.replace(/key=[^&\s]+/gi, "key=***");
  if (key && key.length > 5) {
    sanitized = sanitized.split(key).join("***");
  }
  return sanitized;
}

export async function verifyGeminiConnection(): Promise<{ success: boolean; message: string }> {
  loadEnv();

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const modelName = process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";

  console.log("==================================================");
  console.log("🔍 [Gemini Verification] Testing Google GenAI Connectivity");
  console.log("==================================================");
  console.log(`Target Model : ${modelName}`);

  // 1. Check GEMINI_API_KEY presence and validity
  if (!apiKey) {
    const err = "ÉCHEC : Variable GEMINI_API_KEY absente du fichier .env ou de l'environnement.";
    console.error(`❌ ${err}`);
    return { success: false, message: err };
  }

  if (apiKey === "your_gemini_api_key" || apiKey === "placeholder_gemini_api_key" || apiKey.length < 10) {
    const err = "ÉCHEC : GEMINI_API_KEY contient un placeholder ou une clé invalide. Veuillez renseigner une vraie clé API Gemini dans .env.";
    console.error(`❌ ${err}`);
    return { success: false, message: err };
  }

  console.log("✅ GEMINI_API_KEY détectée (clé masquée pour des raisons de sécurité).");

  // 2. Initialize Gemini Client
  let client: GoogleGenAI;
  try {
    client = new GoogleGenAI({ apiKey });
    console.log("✅ Client GoogleGenAI initialisé avec succès.");
  } catch (initErr: any) {
    const safeMsg = sanitize(initErr?.message || "Erreur inconnue à l'initialisation", apiKey);
    console.error(`❌ Échec de l'initialisation du client : ${safeMsg}`);
    return { success: false, message: safeMsg };
  }

  // 3. Send minimal prompt to Gemini 3.5 Flash Lite
  const testPrompt = "Test de connectivité. Réponds par un seul mot : PONG";
  console.log(`📡 Envoi du prompt de test au modèle '${modelName}'...`);

  try {
    const response = await client.models.generateContent({
      model: modelName,
      contents: testPrompt,
      config: {
        temperature: 0,
      },
    });

    // 4. Verify text response
    const replyText = response.text?.trim();

    if (!replyText || replyText.length === 0) {
      const err = "Échec : Réponse vide retournée par l'API Gemini.";
      console.error(`❌ ${err}`);
      return { success: false, message: err };
    }

    console.log("✅ Réponse textuelle reçue de Gemini avec succès !");
    console.log(`💬 Contenu de la réponse : "${replyText}"`);
    console.log("==================================================");
    console.log(`🎉 VÉRIFICATION RÉUSSIE : L'intégration Gemini (${modelName}) est opérationnelle.`);
    console.log("==================================================");

    return {
      success: true,
      message: `Connectivité confirmée avec le modèle ${modelName}. Réponse: ${replyText}`,
    };
  } catch (apiErr: any) {
    const rawMsg = apiErr?.message || String(apiErr);
    const safeMsg = sanitize(rawMsg, apiKey);

    if (safeMsg.includes("API_KEY_INVALID") || safeMsg.includes("403") || safeMsg.includes("401")) {
      console.error(`❌ Clé API invalide ou non autorisée : ${safeMsg}`);
    } else if (safeMsg.includes("NOT_FOUND") || safeMsg.includes("404")) {
      console.error(`❌ Modèle '${modelName}' indisponible ou déprécié sur cette clé API : ${safeMsg}`);
    } else if (safeMsg.includes("fetch failed") || safeMsg.includes("ENOTFOUND") || safeMsg.includes("ETIMEDOUT")) {
      console.error(`❌ Échec réseau ou connectivité inaccessible : ${safeMsg}`);
    } else {
      console.error(`❌ Erreur de l'API Gemini : ${safeMsg}`);
    }

    return { success: false, message: safeMsg };
  }
}

// Execute directly if run via CLI
if (process.argv[1]?.endsWith("verify-gemini.ts")) {
  verifyGeminiConnection()
    .then((result) => {
      process.exitCode = result.success ? 0 : 1;
    })
    .catch((fatalErr) => {
      console.error("Erreur fatale:", sanitize(fatalErr?.message || String(fatalErr)));
      process.exitCode = 1;
    });
}
