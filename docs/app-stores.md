# App Store og Google Play

Appen "Patrick Simiglai" pakkes med Capacitor. Det er den samme React-app som på app.patricksimiglai.com, lagt ind i en rigtig iOS- og Android-app. Data kommer fra Supabase som før.

- **Bundle ID / pakkenavn:** `com.patricksimiglai.app`
- **Version:** 1.0.0
- **Kun iPhone:** iPads kører iPhone-versionen, så der skal ikke laves iPad-skærmbilleder.
- **Kun stående format.**

## Hvad er anderledes i app-versionen

| | Web (app.patricksimiglai.com) | App Store / Google Play |
|---|---|---|
| Opret konto | Ja | Nej, kun log ind for eksisterende medlemmer |
| Priser, køb, Stripe | Ja | Nej. Ingen priser, købsknapper eller links til køb |
| Låste funktioner | "Lås op med Perform" + pris | "Indgår i Perform." |
| Konto uden medlemskab | Planvalg | "Din konto har ikke et aktivt medlemskab endnu" + log ud + slet konto |
| Links (privatliv, TrainingPeaks, Calendly …) | Ny fane | In-app browser; appen forlader aldrig sig selv |
| Strava | Redirect | In-app browser, tilbage via `com.patricksimiglai.app://` |
| Android tilbage-knap | — | Underside → fane → I dag → luk |

**Hvorfor uden køb:** Apple og Google kræver deres egen betaling (15–30 %) for digitale abonnementer, der købes i appen. De forbyder også at henvise til billigere køb andre steder (Apple 3.1.1/3.1.3, Google Payments). Løsningen er den samme, som coaching-, fitness- og SaaS-apps bruger:

- Medlemskabet sælges som coaching på web og direkte af Patrick.
- Appen bruges kun til det, medlemmet allerede har.
- Koden styres af `CAN_BUY` / `IS_NATIVE` i `src/lib/native.ts`.

**Moderering af Team-feedet** (Apple 1.2, Google UGC-politik):

- **Anmeld:** Medlemmer kan anmelde opslag og kommentarer. Anmeldelsen lander i coach-chatten (🚩) og i tabellen `content_reports`.
- **Bloker:** Medlemmer kan blokere andre medlemmer.
- **Regel:** Opt-in-kortet viser reglen "vær venlig".
- **Fjern:** Patrick kan slette alle opslag og kommentarer.

## Byg

```bash
npm run app:sync          # byg web + kopier ind i ios/ og android/
npm run android:release   # signeret .aab til Google Play (kræver android/keystore.properties)
```

- **iOS** kræver Xcode på en Mac, eller Codemagic (`codemagic.yaml`), som bygger på en cloud-Mac og sender til TestFlight.
- **Android upload-nøgle:** `patricksimiglai-upload.jks` og adgangskoden ligger **ikke** i git. Opbevar dem i en password manager, for du skal bruge dem til alle opdateringer.
  - `android/keystore.properties` peger på nøglen og indeholder: `storeFile=…`, `storePassword=…`, `keyAlias=upload`, `keyPassword=…`.
- **Nye ikoner/splash:** Læg nye kilder i `assets/` og kør `npm run app:assets`.
- **Ved hver opdatering:**
  - Hæv `versionName` i `android/app/build.gradle` og `MARKETING_VERSION` i Xcode.
  - Hæv build-nummeret. Codemagic gør det automatisk; lokalt sættes `VERSION_CODE=2 npm run android:release`.

## Trin for trin (Patrick)

### 1. Konti (én gang)

- **Apple Developer Program** (99 USD/år): developer.apple.com/programs/enroll.
  - Tilmeld som **organisation** (Simiglai LLC). Det kræver et D-U-N-S-nummer, som er gratis og tager 1–5 dage.
  - Så står "Simiglai LLC" som udgiver.
- **Google Play Console** (25 USD én gang): play.google.com/console.
  - Vælg **Organisation** med samme D-U-N-S.
  - Personlige konti skal først have 12 testere i 14 dage, før appen må udgives. Det skal organisationskonti ikke.

### 2. Google Play

1. **Opret app:**
   - Navn "Patrick Simiglai", standardsprog dansk, App, Gratis.
2. **Opsæt appen:** Udfyld felterne med teksterne nedenfor.
   - Privatlivspolitik: https://app.patricksimiglai.com/privatliv
   - Appadgang: demokontoen.
   - Annoncer: Nej.
   - Indholdsvurdering: spørgeskema, "brugere kan interagere".
   - Målgruppe: 18+.
   - Datasikkerhed: se nedenfor.
   - Erklæring for sundhedsapps: fitness og ernæring, ikke medicinsk udstyr.
3. **Test → Intern test → Opret version:** Upload `app-release.aab`.
   - Vælg "Lad Google administrere og beskytte din app-signeringsnøgle".
4. **Butiksopslag:** Upload ikon, skærmbilleder og feature-grafik (1024×500).
5. **Produktion → Opret version → Send til gennemgang:** Typisk 1–7 dage.

### 3. App Store

1. **App Store Connect → Apps → +:**
   - iOS, navn "Patrick Simiglai", primært sprog dansk.
   - Bundle ID `com.patricksimiglai.app`, SKU `patricksimiglai-app`.
2. **Codemagic:**
   - Log ind med GitHub på codemagic.io, tilføj repoet `simiglai/app`.
   - **API-nøgle:** I App Store Connect → Brugere og adgang → Integrationer, opret en nøgle med rollen "App Manager".
   - **Tilføj nøglen:** Læg den i Codemagic under Team → Integrations → Developer Portal med navnet `Patrick Simiglai ASC`.
   - **Start bygget:** Kør workflowet "iOS → TestFlight" fra branchen.
3. **TestFlight:** Installer TestFlight på din iPhone og test appen.
4. **Udfyld appsiden:**
   - Tekster og skærmbilleder (6,9").
   - Privatliv: svarene nedenfor.
   - Aldersgrænse: spørgeskemaet.
   - Kategori: Sundhed og fitness.
   - Gennemgangsoplysninger: demokonto og noten nedenfor.
5. **Send til gennemgang:** Typisk 1–3 dage.

## Butikstekster

### Dansk

- **Navn (30):** Patrick Simiglai
- **Undertitel / kort beskrivelse (30 / 80):** Coaching, sundhed og ansvar / Din daglige coaching med Patrick Simiglai: check-in, træning, sundhed og team.

**Beskrivelse:**

> Appen for medlemmer af Team Simiglai: personlig coaching med Patrick Simiglai, hver dag.
>
> **HVER DAG**
> • Morgen-check-in: humør, energi, søvn og dagens 3 vigtigste
> • Udfordrende spørgsmål, der holder dig ærlig
> • Aftenevaluering og ugentlig refleksion
> • Streaks, der gør vaner synlige
>
> **SUNDHED**
> • Tag et billede af dit måltid – AI estimerer kalorier og makroer
> • Vægt, søvn og udvikling over tid
> • Sundhedsagent, Strava og makromål efter træningen (Perform og op)
> • Blodprøver og kosttilskudsplan (Elite og op)
>
> **TRÆNING**
> • Dit personlige program fra Patrick i TrainingPeaks
> • Træn med Patrick på video
>
> **TEAM SIMIGLAI**
> • Se hvad teamet træner, giv 👏 og kommentarer
> • Du bestemmer selv, om du deler – kun fornavn og træning, aldrig dine noter
>
> **DIN COACH**
> • Chat direkte med Patrick og send dagens check-in
>
> Appen kræver et medlemskab af Team Simiglai. Dine sundhedsdata er private og deles aldrig med andre medlemmer.

**Nøgleord (Apple, 100):** coaching,mentor,vaner,disciplin,sundhed,kost,makro,træning,mål,motivation,ansvar,mindset

### English

- **Subtitle / short description:** Coaching, health & accountability / Daily coaching with Patrick Simiglai: check-ins, training, health and team.

**Description:**

> The app for members of Team Simiglai: personal coaching with Patrick Simiglai, every day.
>
> **EVERY DAY**
> • Morning check-in: mood, energy, sleep and your top 3
> • Challenge questions that keep you honest
> • Evening review and weekly reflection
> • Streaks that make habits visible
>
> **HEALTH**
> • Snap a photo of your meal – AI estimates calories and macros
> • Weight, sleep and trends over time
> • Health agent, Strava and macro targets that follow your training (Perform and up)
> • Lab results and supplement plan (Elite and up)
>
> **TRAINING**
> • Your personal program from Patrick in TrainingPeaks
> • Train with Patrick on video
>
> **TEAM SIMIGLAI**
> • See what the team is training, give 👏 and comments
> • Sharing is opt-in – first name and workouts only, never your notes
>
> **YOUR COACH**
> • Chat directly with Patrick and send today's check-in
>
> Requires a Team Simiglai membership. Your health data is private and never shared with other members.

**Keywords:** coaching,mentor,habits,discipline,health,nutrition,macros,training,goals,motivation,accountability

- **Support-URL:** https://app.patricksimiglai.com · **Marketing-URL:** https://patricksimiglai.com
- **Privatlivspolitik:** https://app.patricksimiglai.com/privatliv
- **Copyright:** 2026 Simiglai LLC

## Gennemgang (begge butikker)

**Demokonto:** `appreview@patricksimiglai.com`.

- Adgangskoden er sendt i chatten og ligger ikke her.
- Kontoen er Elite, har 14 dages eksempeldata og deler ikke i Team-feedet.
- Lad den ligge, så længe appen er i butikkerne. Patrick ser den som klienten "Alex".

**Note til Apple / Google (engelsk):**

> Patrick Simiglai is a personal coaching service (1:1 coaching calls, accountability and programs delivered by coach Patrick Simiglai). Memberships are sold outside the app as part of the coaching agreement; the app does not offer any purchases, prices or links to purchase, and account creation is not available in the app. It is a companion app for existing clients (guideline 3.1.3(b)/(d)).
>
> Sign in with the demo account above (Elite membership with sample data). Tabs: Today (daily check-in), Train, Health (meal photo → AI macro estimate, weight/sleep trends), Team (opt-in activity feed between members, with report and block on every post and comment; reports go to the coach, who removes offending content), Coach (chat with the coach), Me (profile, account deletion under "Delete my account").
>
> Health data is used only to provide the features, is never shared with other members or used for advertising, and the app does not provide medical advice.

## Privatliv: Apple "App Privacy"

**Sporing:** Nej.

Alle typer herunder er "Knyttet til brugeren" og bruges kun til "App-funktionalitet":

| Datatype | Indsamles | Hvorfor |
|---|---|---|
| Kontaktoplysninger: navn, e-mail | Ja | Konto |
| Sundhed og fitness: sundhed, fitness | Ja | Check-in, måltider, vægt, søvn, træning |
| Brugerindhold: fotos | Ja | Måltidsbilleder til AI-estimat |
| Brugerindhold: andet | Ja | Refleksioner, beskeder, Team-opslag |
| Identifikatorer: bruger-ID | Ja | Konto |
| Køb, placering, kontakter, browsing, diagnostik, reklame | Nej | — |

## Google Play: "Datasikkerhed"

- **Indsamler data:** Ja
- **Deler data med tredjepart:** Nej
  - Databehandlere (Supabase, Anthropic, Strava, Resend) tæller ikke som deling.
- **Krypteret under overførsel:** Ja
- **Brugeren kan anmode om sletning:** Ja.
  - I appen: Mig → Slet min konto.
  - På web: app.patricksimiglai.com, samme sted.
  - Eller på e-mail: ps@patricksimiglai.com.

| Kategori | Felter | Formål |
|---|---|---|
| Personlige oplysninger | Navn, e-mail, bruger-id | Appfunktion, kontoadministration |
| Sundhed og fitness | Sundhedsoplysninger, fitnessoplysninger | Appfunktion |
| Fotos | Fotos | Appfunktion |
| Beskeder | Andre beskeder i appen | Appfunktion |
| Appaktivitet | Andet brugergenereret indhold | Appfunktion |

Alt er obligatorisk for kontoen, undtagen måltidsfotos, sundhedsfelterne og Team-deling, som er valgfri.
