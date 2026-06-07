import os
import sys
import mysql.connector
from fpdf import FPDF
from fpdf.enums import XPos, YPos
from datetime import datetime, timedelta
from dotenv import load_dotenv

load_dotenv()

DB_CONFIG = {
    "host":     os.getenv("DB_HOST",     "localhost"),
    "port":     int(os.getenv("DB_PORT", 3306)),
    "user":     os.getenv("DB_USER",     "root"),
    "password": os.getenv("DB_PASSWORD", ""),
    "database": os.getenv("DB_NAME",     "netctrl"),
}

def get_rapport_data():
    conn   = mysql.connector.connect(**DB_CONFIG)
    cursor = conn.cursor(dictionary=True)

    since = datetime.now() - timedelta(days=7)

    cursor.execute("""
        SELECT device_name, type, niveau, message, status, created_at
        FROM incidents
        WHERE created_at >= %s
        ORDER BY created_at DESC
    """, (since,))
    incidents_db = cursor.fetchall()

    cursor.execute("SELECT COUNT(DISTINCT device_name) AS total FROM incidents")
    nb_equipements = cursor.fetchone()["total"] or 0

    conn.close()

    semaine_debut = (datetime.now() - timedelta(days=7)).strftime("%d/%m/%Y")
    semaine_fin   = datetime.now().strftime("%d/%m/%Y")

    incidents_formates = []
    for inc in incidents_db:
        niveau_num = 3 if inc["niveau"] == "critical" else 2 if inc["niveau"] == "warning" else 1

        incidents_formates.append({
            "equipement": inc["device_name"],
            "probleme":   inc["type"],
            "jour":       inc["created_at"].strftime("%A %Hh%M"),
            "action":     "Alerte envoyee (Telegram + Email)",
            "resolution": "En cours" if inc["status"] == "ongoing" else "Resolu",
            "niveau":     niveau_num,
        })

    critiques     = sum(1 for i in incidents_db if i["niveau"] == "critical")
    disponibilite = round(max(0, 100 - (len(incidents_db) * 0.5)), 1)

    recommandations = []

    devices_critiques = {
        i["device_name"]
        for i in incidents_db
        if i["niveau"] == "critical"
    }

    for dev in devices_critiques:
        recommandations.append(
            f"Verifier et sécuriser {dev} (incidents critiques détectés)"
        )

    if not recommandations:
        recommandations.append(
            "Aucun incident critique — continuer la surveillance normale"
        )

    return {
        "semaine":             f"{semaine_debut} - {semaine_fin}",
        "equipements":         nb_equipements,
        "incidents_total":     len(incidents_db),
        "incidents_critiques": critiques,
        "disponibilite":       disponibilite,
        "incidents":           incidents_formates,
        "recommandations":     recommandations,
    }


class RapportPDF(FPDF):

    def header(self):
        self.set_fill_color(46, 117, 182)
        self.rect(0, 0, 210, 30, 'F')
        self.set_font("Helvetica", "B", 16)
        self.set_text_color(255, 255, 255)
        self.set_y(8)
        self.cell(0, 8, "PLATEFORME DE SUPERVISION RESEAU", align="C")
        self.ln(8)
        self.set_font("Helvetica", "", 10)
        self.cell(0, 6, "Rapport Hebdomadaire Automatique", align="C")
        self.ln(15)
        self.set_text_color(0, 0, 0)

    def footer(self):
        self.set_y(-15)
        self.set_font("Helvetica", "I", 8)
        self.set_text_color(128, 128, 128)
        self.cell(
            0, 10,
            f"Rapport genere le {datetime.now().strftime('%d/%m/%Y a %H:%M')} | Page {self.page_no()}",
            align="C"
        )

    def titre_section(self, titre):
        self.set_font("Helvetica", "B", 12)
        self.set_fill_color(235, 243, 251)
        self.set_text_color(46, 117, 182)
        self.cell(0, 8, f"  {titre}", fill=True, new_x=XPos.LMARGIN, new_y=YPos.NEXT)
        self.set_text_color(0, 0, 0)
        self.ln(3)

    def ligne_info(self, label, valeur, couleur=None):
        self.set_font("Helvetica", "B", 10)
        self.cell(80, 7, f"  {label}")
        self.set_font("Helvetica", "", 10)
        if couleur:
            self.set_text_color(*couleur)
        self.cell(0, 7, str(valeur), new_x=XPos.LMARGIN, new_y=YPos.NEXT)
        self.set_text_color(0, 0, 0)


def generer_rapport(data):
    pdf = RapportPDF()
    pdf.add_page()
    pdf.set_auto_page_break(auto=True, margin=15)

    pdf.set_font("Helvetica", "B", 11)
    pdf.set_text_color(128, 128, 128)
    pdf.cell(0, 8, f"Semaine du {data['semaine']}", align="C", new_x=XPos.LMARGIN, new_y=YPos.NEXT)
    pdf.set_text_color(0, 0, 0)
    pdf.ln(5)

    # ── RESUME GENERAL ───────────────────────────────────────────
    pdf.titre_section("RESUME GENERAL")
    pdf.ligne_info("Equipements surveilles :", data['equipements'])
    pdf.ligne_info(
        "Incidents cette semaine :", data['incidents_total'],
        couleur=(255, 140, 0) if data['incidents_total'] > 0 else None
    )
    pdf.ligne_info(
        "Incidents critiques :", data['incidents_critiques'],
        couleur=(200, 60, 60) if data['incidents_critiques'] > 0 else None
    )
    pdf.ligne_info(
        "Disponibilite moyenne :", f"{data['disponibilite']}%",
        couleur=(70, 160, 70)
    )
    pdf.ln(5)

    # ── DETAIL DES INCIDENTS ─────────────────────────────────────
    pdf.titre_section("DETAIL DES INCIDENTS")

    if not data['incidents']:
        pdf.set_font("Helvetica", "I", 10)
        pdf.cell(0, 7, "  Aucun incident cette semaine.", new_x=XPos.LMARGIN, new_y=YPos.NEXT)
        pdf.ln(3)
    else:
        for i, inc in enumerate(data['incidents'], 1):
            if inc['niveau'] == 3:
                couleur_niveau, label_niveau = (200, 60, 60),  "CATASTROPHIQUE"
            elif inc['niveau'] == 2:
                couleur_niveau, label_niveau = (255, 69, 0),   "CRITIQUE"
            else:
                couleur_niveau, label_niveau = (255, 140, 0),  "AVERTISSEMENT"

            pdf.set_font("Helvetica", "B", 10)
            pdf.set_fill_color(245, 245, 245)
            pdf.cell(0, 7, f"  {i}. {inc['equipement']}", fill=True, new_x=XPos.LMARGIN, new_y=YPos.NEXT)

            pdf.set_font("Helvetica", "B", 9)
            pdf.set_text_color(*couleur_niveau)
            pdf.cell(0, 6, f"     Niveau : {label_niveau}", new_x=XPos.LMARGIN, new_y=YPos.NEXT)

            pdf.set_text_color(0, 0, 0)
            pdf.set_font("Helvetica", "", 9)
            pdf.cell(0, 6, f"     Probleme  : {inc['probleme']} - {inc['jour']}", new_x=XPos.LMARGIN, new_y=YPos.NEXT)
            pdf.cell(0, 6, f"     Action    : {inc['action']}",                   new_x=XPos.LMARGIN, new_y=YPos.NEXT)
            pdf.cell(0, 6, f"     Statut    : {inc['resolution']}",               new_x=XPos.LMARGIN, new_y=YPos.NEXT)
            pdf.ln(3)

    # ── RECOMMANDATIONS ──────────────────────────────────────────
    pdf.titre_section("RECOMMANDATIONS")
    pdf.set_font("Helvetica", "", 10)
    for rec in data['recommandations']:
        pdf.cell(0, 7, f"  - {rec}", new_x=XPos.LMARGIN, new_y=YPos.NEXT)
    pdf.ln(5)

    # ── PIED DE PAGE ─────────────────────────────────────────────
    pdf.set_fill_color(46, 117, 182)
    pdf.set_text_color(255, 255, 255)
    pdf.set_font("Helvetica", "B", 9)
    pdf.cell(
        0, 8,
        "  Ce rapport a ete genere automatiquement par la Plateforme de Supervision Reseau",
        fill=True, new_x=XPos.LMARGIN, new_y=YPos.NEXT
    )

    # ── SAUVEGARDE ───────────────────────────────────────────────
    dossier = os.path.join(os.path.dirname(os.path.abspath(__file__)), "rapports_pdf")
    os.makedirs(dossier, exist_ok=True)

    nom_fichier = os.path.join(
        dossier,
        f"rapport_supervision_{datetime.now().strftime('%Y%m%d_%H%M%S')}.pdf"
    )

    pdf.output(nom_fichier)

    # ← Ces 2 lignes sont CRITIQUES — Node les lit pour récupérer le chemin
    print(f"PDF genere : {nom_fichier}", flush=True)
    print(f"PDF_PATH:{os.path.abspath(nom_fichier)}", flush=True)

    return nom_fichier


if __name__ == "__main__":
    data = get_rapport_data()
    generer_rapport(data)