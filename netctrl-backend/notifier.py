import os
import mysql.connector
import requests
import smtplib
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from datetime import datetime
from dotenv import load_dotenv

load_dotenv()

# ─── Config BDD depuis .env ──────────────────────────────────────
DB_CONFIG = {
    "host":     os.getenv("DB_HOST",     "localhost"),
    "port":     int(os.getenv("DB_PORT", 3306)),
    "user":     os.getenv("DB_USER",     "root"),
    "password": os.getenv("DB_PASSWORD", ""),
    "database": os.getenv("DB_NAME",     "netctrl"),
}

def get_config():
    conn   = mysql.connector.connect(**DB_CONFIG)
    cursor = conn.cursor(dictionary=True)
    cursor.execute("SELECT * FROM system_settings LIMIT 1")
    config = cursor.fetchone()
    conn.close()
    return config

def notifier(niveau, equipement, metrique, valeur):
    config = get_config()
    envoyer_telegram(niveau, equipement, metrique, valeur, config)
    envoyer_email(niveau, equipement, metrique, valeur, config)
    print(f"✅ Alerte envoyée — {equipement} — {metrique} : {valeur}")

def envoyer_telegram(niveau, equipement, metrique, valeur, config):
    token   = config.get("telegram_token", "")
    chat_id = config.get("telegram_chat_id", "")

    if not token or not chat_id:
        print("⚠️  Telegram non configuré — alerte ignorée")
        return

    emojis = {1: "⚠️", 2: "🔴", 3: "🚨"}
    titres = {1: "AVERTISSEMENT", 2: "CRITIQUE", 3: "CATASTROPHIQUE"}

    message = f"""
{emojis[niveau]} <b>{titres[niveau]}</b>
━━━━━━━━━━━━━━━━━━
🖥️ Équipement : {equipement}
📊 Métrique : {metrique}
📈 Valeur : {valeur}
🕐 Heure : {datetime.now().strftime("%H:%M:%S")}
━━━━━━━━━━━━━━━━━━
    """
    try:
        url = f"https://api.telegram.org/bot{token}/sendMessage"
        requests.post(url, data={
            "chat_id":    chat_id,
            "text":       message,
            "parse_mode": "HTML"
        })
    except Exception as e:
        print(f"❌ Erreur Telegram : {e}")

def envoyer_email(niveau, equipement, metrique, valeur, config):
    expediteur = config.get("email_expediteur", "")
    directeur  = config.get("email_directeur", "")
    password   = config.get("smtp_password", "")

    if not password:
        print("⚠️  SMTP non configuré — email ignoré")
        return

    emojis   = {1: "⚠️",           2: "🔴",      3: "🚨"          }
    titres   = {1: "AVERTISSEMENT", 2: "CRITIQUE", 3: "CATASTROPHIQUE"}
    couleurs = {1: "#FFA500",       2: "#FF4500",  3: "#FF0000"     }

    sujet = f"{emojis[niveau]} ALERTE — {titres[niveau]} — {equipement}"
    corps = f"""
    <html><body style="font-family: Arial;">
        <h2 style="color: {couleurs[niveau]};">
            {emojis[niveau]} ALERTE {titres[niveau]}
        </h2>
        <p>🖥️ <b>Équipement :</b> {equipement}</p>
        <p>📊 <b>Métrique :</b> {metrique}</p>
        <p>📈 <b>Valeur :</b>
            <span style="color:{couleurs[niveau]}"><b>{valeur}</b></span>
        </p>
        <p>🕐 <b>Heure :</b> {datetime.now().strftime("%d/%m/%Y à %H:%M:%S")}</p>
    </body></html>
    """
    msg = MIMEMultipart("alternative")
    msg["Subject"] = sujet
    msg["From"]    = expediteur
    msg["To"]      = directeur
    msg.attach(MIMEText(corps, "html"))

    try:
        with smtplib.SMTP_SSL("smtp.gmail.com", 465) as serveur:
            serveur.login(expediteur, password)
            serveur.sendmail(expediteur, directeur, msg.as_string())
    except Exception as e:
        print(f"❌ Erreur email : {e}")


# Après
if __name__ == "__main__":
    import sys

    # Appelé depuis Node : python notifier.py <niveau> <equipement> <metrique> <valeur>
    if len(sys.argv) == 5:
        niveau     = int(sys.argv[1])
        equipement = sys.argv[2]
        metrique   = sys.argv[3]
        valeur     = sys.argv[4]
        notifier(niveau, equipement, metrique, valeur)

    # Test manuel : python notifier.py
    else:
        notifier(1, "Serveur Principal", "CPU", "85%")
        notifier(2, "Serveur Principal", "CPU", "92%")
        notifier(3, "Serveur Principal", "CPU", "97%")