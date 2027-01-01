/** Unbreakable 30: one task a day for 30 days. Patrick can replace the texts and add a video per day (Vimeo). */
import type { Lang } from '../i18n';

export type ChallengeDay = { title: string; task: string; why: string; question: string; video?: string };
/** Two questions a day: one in the morning that lifts you, one in the evening that makes you see what you did. */
export type DayQuestions = { morning: string; evening: string };
type Week = { name: string; days: ChallengeDay[] };

export const CHALLENGE_LENGTH = 30;

/** The three things you hold every day, on top of the day's task. */
export const DAILY_THREE: Record<Lang, string[]> = {
  da: ['I seng i tide: 7+ timers søvn', '30 minutters bevægelse', 'Gør én ting, der er svær'],
  en: ['In bed on time: 7+ hours of sleep', '30 minutes of movement', 'Do one hard thing'],
};

const d = (title: string, task: string, why: string, question: string): ChallengeDay => ({ title, task, why, question });

const DA: Week[] = [
  {
    name: 'Uge 1 · Fundament',
    days: [
      d('Dit hvorfor', 'Skriv ned, hvorfor du gør de her 30 dage. Hvem vil du være på dag 30?', 'Et stærkt hvorfor bærer dig igennem de dage, hvor motivationen er væk.', 'Hvorfor gør du det her?'),
      d('Løftet til dig selv', 'Giv dig selv ét lille løfte i dag. Skriv det ned, og hold det, før du går i seng.', 'Selvtillid er at stole på sit eget ord. Den bygges af små løfter, du holder.', 'Hvad lovede du dig selv?'),
      d('Telefonfri første time', 'Ingen telefon den første time efter du er vågnet.', 'Din morgen bestemmer din dag. Start med dine egne tanker, ikke andres.', 'Hvad gjorde du med den time?'),
      d('8.000 skridt', 'Gå mindst 8.000 skridt i dag.', 'Skridt er den nemmeste motion, og den virker på krop, søvn og humør.', 'Hvor mange skridt nåede du?'),
      d('Tidligt i seng', 'Gå i seng 30 minutter tidligere end normalt.', 'Søvn er fundamentet for alt andet. Uden søvn ingen disciplin.', 'Hvad skulle du give slip på for at nå det?'),
      d('Ryd op', 'Ryd op ét sted, du har undgået: en skuffe, en mail-indbakke, bilen.', 'Rod udenfor giver rod indeni. Små sejre bygger momentum.', 'Hvordan føltes det bagefter?'),
      d('Første uge', 'Se tilbage på ugen. Hvad var svært, og hvad var nemt?', 'Den, der kigger tilbage, lærer. Den, der ikke gør, gentager.', 'Hvad har du lært om dig selv?'),
    ],
  },
  {
    name: 'Uge 2 · Krop',
    days: [
      d('Protein', 'Spis protein til hvert måltid i dag.', 'Protein holder dig mæt, bygger muskler og stabiliserer energien.', 'Hvad spiste du?'),
      d('Uden musik', 'Gå eller løb 30 minutter uden musik eller podcast.', 'Stilhed lærer dig at være alene med dine tanker. Det er mental styrke.', 'Hvilke tanker kom?'),
      d('Ingen sukker', 'Ingen tilsat sukker i dag.', 'En dag uden sukker viser dig, hvor meget det styrer dig.', 'Hvornår var det sværest?'),
      d('100 squats', 'Lav 100 squats fordelt over dagen.', 'Du behøver ikke et fitnesscenter for at blive stærk. Bare en beslutning.', 'Hvordan fordelte du dem?'),
      d('Fra bunden', 'Lav dit aftensmåltid fra bunden.', 'Når du laver maden selv, ved du, hvad du putter i kroppen.', 'Hvad lavede du?'),
      d('Sammen', 'Træn sammen med en anden i dag.', 'Det er nemmere at holde, hvad man har lovet en anden.', 'Hvem trænede du med?'),
      d('Mål dig selv', 'Mål noget: vægt, tid på en tur, skridt eller hvilepuls.', 'Det, du måler, kan du forbedre.', 'Hvad målte du, og hvad vil du nå?'),
    ],
  },
  {
    name: 'Uge 3 · Mind',
    days: [
      d('Kold bruser', 'Slut dit bad med 60 sekunders koldt vand.', 'Du lærer at blive rolig, når det er ubehageligt. Det kan du bruge hele livet.', 'Hvad sagde din hjerne til dig?'),
      d('Det sværeste først', 'Gør dagens sværeste opgave, før du gør noget andet.', 'Når det sværeste er gjort, kører resten af dagen på medvind.', 'Hvad var det, og hvordan føltes det?'),
      d('Sig nej', 'Sig nej til én ting, der ikke flytter dig mod dit mål.', 'Hvert nej er et ja til det, der betyder noget.', 'Hvad sagde du nej til?'),
      d('Stilhed', 'Sid 10 minutter i stilhed. Ingen telefon, ingen lyd.', 'Ro er ikke spild af tid. Det er der, du hører dig selv.', 'Hvad lagde du mærke til?'),
      d('Taknemmelighed', 'Skriv 3 ting, du er taknemmelig for.', 'Taknemmelighed flytter fokus fra det, der mangler, til det, du har.', 'Hvilke 3 ting?'),
      d('Frygt', 'Gør én ting, du er bange for eller har udskudt.', 'Mod er ikke at være uden frygt. Det er at gøre det alligevel.', 'Hvad gjorde du?'),
      d('Hvem bliver du?', 'Beskriv den person, du er ved at blive.', 'Identitet slår motivation. Gør det, den person ville gøre.', 'Hvem er du ved at blive?'),
    ],
  },
  {
    name: 'Uge 4 · Mod',
    days: [
      d('Dit store mål', 'Sæt et mål, der skræmmer dig lidt. Skriv det ned.', 'Store mål trækker dig frem. Små mål holder dig, hvor du er.', 'Hvad er dit store mål?'),
      d('Handlingsplan', 'Del målet op i 3 delmål og ét skridt, du tager i morgen.', 'Et mål uden en plan er bare et ønske.', 'Hvad er dit første skridt?'),
      d('Fortæl det', 'Fortæl en anden om dit mål.', 'Når du siger det højt, bliver det virkeligt, og nogen holder dig op på det.', 'Hvem fortalte du det til?'),
      d('Længst i år', 'Lav den længste gå- eller løbetur, du har lavet i år.', 'Du er stærkere, end du tror. Det skal du se med dine egne øjne.', 'Hvor langt nåede du?'),
      d('Ingen klager', 'Ingen klager i hele dag. Hverken højt eller i dit hoved.', 'Klager giver ansvaret væk. Uden klager tager du det tilbage.', 'Hvornår var du lige ved?'),
      d('Giv', 'Gør noget for en anden uden at forvente noget igen.', 'At give gør dig stærkere, ikke svagere.', 'Hvad gjorde du?'),
      d('Brev til dig', 'Skriv et brev til dig selv om 1 år.', 'Du er ved at skabe den person, der skal læse det.', 'Hvad skrev du?'),
      d('Klar til finalen', 'Planlæg din finale i morgen: hvad, hvornår og hvor.', 'De bedste præstationer er planlagt.', 'Hvad er din finale?'),
      d('Finalen 🏁', 'Din egen grænse: 10 km, 100 burpees, en tur ved solopgang eller dit eget valg.', 'Du har holdt i 30 dage. I dag beviser du, hvem du er blevet.', 'Hvordan føltes det at gennemføre?'),
    ],
  },
];

const EN: Week[] = [
  {
    name: 'Week 1 · Foundation',
    days: [
      d('Your why', 'Write down why you are doing these 30 days. Who do you want to be on day 30?', 'A strong why carries you through the days when motivation is gone.', 'Why are you doing this?'),
      d('The promise to yourself', 'Make yourself one small promise today. Write it down and keep it before you go to bed.', 'Confidence is trusting your own word. It is built from small promises you keep.', 'What did you promise yourself?'),
      d('Phone-free first hour', 'No phone for the first hour after you wake up.', 'Your morning decides your day. Start with your own thoughts, not other people’s.', 'What did you do with that hour?'),
      d('8,000 steps', 'Walk at least 8,000 steps today.', 'Steps are the easiest exercise, and they work on body, sleep and mood.', 'How many steps did you get?'),
      d('Early to bed', 'Go to bed 30 minutes earlier than usual.', 'Sleep is the foundation of everything else. No sleep, no discipline.', 'What did you have to let go of?'),
      d('Clear up', 'Clear up one place you have avoided: a drawer, your inbox, the car.', 'Mess outside gives mess inside. Small wins build momentum.', 'How did it feel afterwards?'),
      d('First week', 'Look back on the week. What was hard, and what was easy?', 'Those who look back learn. Those who don’t, repeat.', 'What have you learned about yourself?'),
    ],
  },
  {
    name: 'Week 2 · Body',
    days: [
      d('Protein', 'Eat protein with every meal today.', 'Protein keeps you full, builds muscle and steadies your energy.', 'What did you eat?'),
      d('No music', 'Walk or run 30 minutes without music or podcasts.', 'Silence teaches you to be alone with your thoughts. That is mental strength.', 'What thoughts came up?'),
      d('No sugar', 'No added sugar today.', 'One day without sugar shows you how much it controls you.', 'When was it hardest?'),
      d('100 squats', 'Do 100 squats spread over the day.', 'You don’t need a gym to get strong. Just a decision.', 'How did you spread them?'),
      d('From scratch', 'Cook your dinner from scratch.', 'When you cook yourself, you know what goes into your body.', 'What did you make?'),
      d('Together', 'Train with someone else today.', 'It’s easier to keep a promise you made to someone else.', 'Who did you train with?'),
      d('Measure yourself', 'Measure something: weight, time on a route, steps or resting heart rate.', 'What you measure, you can improve.', 'What did you measure, and what is your target?'),
    ],
  },
  {
    name: 'Week 3 · Mind',
    days: [
      d('Cold shower', 'End your shower with 60 seconds of cold water.', 'You learn to stay calm when it’s uncomfortable. You can use that your whole life.', 'What did your brain tell you?'),
      d('Hardest first', 'Do the hardest task of the day before anything else.', 'Once the hardest is done, the rest of the day has a tailwind.', 'What was it, and how did it feel?'),
      d('Say no', 'Say no to one thing that doesn’t move you towards your goal.', 'Every no is a yes to what matters.', 'What did you say no to?'),
      d('Silence', 'Sit in silence for 10 minutes. No phone, no sound.', 'Calm isn’t a waste of time. It’s where you hear yourself.', 'What did you notice?'),
      d('Gratitude', 'Write 3 things you are grateful for.', 'Gratitude moves your focus from what’s missing to what you have.', 'Which 3 things?'),
      d('Fear', 'Do one thing you are afraid of or have put off.', 'Courage isn’t having no fear. It’s doing it anyway.', 'What did you do?'),
      d('Who are you becoming?', 'Describe the person you are becoming.', 'Identity beats motivation. Do what that person would do.', 'Who are you becoming?'),
    ],
  },
  {
    name: 'Week 4 · Courage',
    days: [
      d('Your big goal', 'Set a goal that scares you a little. Write it down.', 'Big goals pull you forward. Small goals keep you where you are.', 'What is your big goal?'),
      d('Action plan', 'Break the goal into 3 milestones and one step you take tomorrow.', 'A goal without a plan is just a wish.', 'What is your first step?'),
      d('Tell someone', 'Tell someone else about your goal.', 'When you say it out loud it becomes real, and someone holds you to it.', 'Who did you tell?'),
      d('Longest this year', 'Do the longest walk or run you have done this year.', 'You are stronger than you think. You need to see it with your own eyes.', 'How far did you get?'),
      d('No complaining', 'No complaining all day. Not out loud, not in your head.', 'Complaining gives away responsibility. Without it, you take it back.', 'When were you close?'),
      d('Give', 'Do something for someone else without expecting anything back.', 'Giving makes you stronger, not weaker.', 'What did you do?'),
      d('Letter to you', 'Write a letter to yourself one year from now.', 'You are creating the person who will read it.', 'What did you write?'),
      d('Ready for the finale', 'Plan tomorrow’s finale: what, when and where.', 'The best performances are planned.', 'What is your finale?'),
      d('The finale 🏁', 'Your own limit: 10 km, 100 burpees, a sunrise hike, or your own choice.', 'You have held on for 30 days. Today you prove who you have become.', 'How did it feel to finish?'),
    ],
  },
];


const q = (morning: string, evening: string): DayQuestions => ({ morning, evening });
const QUESTIONS: Record<Lang, DayQuestions[]> = {
  da: [
    q('Hvem vil du være om 30 dage, og hvad gør den person i dag?', 'Hvad mærkede du, da du skrev dit hvorfor ned?'),
    q('Hvilket løfte til dig selv har du brudt flest gange, og hvad har det kostet dig?', 'Hvem bliver du, hvis du holder dit ord over for dig selv hver dag?'),
    q('Hvad vil du fylde dine første tanker med i dag?', 'Hvad gav den første time dig, som telefonen plejer at tage?'),
    q('Hvad vil du bevise for dig selv i dag?', 'Hvornår i dag valgte du at blive ved, selvom du kunne stoppe?'),
    q('Hvad vil du give slip på i aften for at give dig selv mere i morgen?', 'Hvad er du stolt af, at du prioriterede i dag?'),
    q('Hvad har du udskudt, som du er klar til at gøre færdigt?', 'Hvordan føles det at have mere plads, både udenfor og indeni?'),
    q('Hvad har denne uge vist dig, at du kan?', 'Hvad vil du sige til dig selv fra dag 1 nu?'),
    q('Hvordan vil du passe på din krop i dag?', 'Hvordan har din krop takket dig i dag?'),
    q('Hvad vil du lytte efter, når der er stille?', 'Hvilken tanke kom, som du ikke havde hørt før?'),
    q('Hvem bestemmer over dine valg i dag: dig eller dine vaner?', 'Hvornår sagde du nej i dag, og hvad sagde du ja til i stedet?'),
    q('Hvad gør du, når det bliver kedeligt?', 'Hvad lærte du om din vedholdenhed i dag?'),
    q('Hvad vil du give dig selv i dag, som du fortjener?', 'Hvordan føltes det at lave noget godt til dig selv fra bunden?'),
    q('Hvem kan du løfte i dag ved at tage dem med?', 'Hvad gav det dig at gøre det sammen med en anden?'),
    q('Hvad vil du se ændre sig på dag 30?', 'Hvad viser dine tal, som du er stolt af?'),
    q('Hvor er du stærkere, end du tror?', 'Hvad sagde du til dig selv i de 60 sekunder?'),
    q('Hvad bliver dagen, når det sværeste er gjort først?', 'Hvordan føltes resten af dagen, da det sværeste var gjort?'),
    q('Hvad er vigtigst for dig lige nu?', 'Hvad fik du plads til, fordi du sagde nej?'),
    q('Hvad har du brug for at høre fra dig selv i dag?', 'Hvad dukkede op i stilheden?'),
    q('Hvad har du allerede, som du glemmer at se?', 'Hvem eller hvad gjorde din dag bedre, end du havde regnet med?'),
    q('Hvad ville du gøre i dag, hvis du ikke var bange?', 'Hvad viste frygten dig, da du gjorde det alligevel?'),
    q('Hvem er du ved at blive?', 'Hvilket bevis har du fra de sidste 21 dage på, at du er den person?'),
    q('Hvad er det største, du tør drømme om?', 'Hvordan føltes det at skrive dit store mål ned?'),
    q('Hvad er det første skridt, du kan tage, uanset hvordan du har det?', 'Hvad gør dit mål mere muligt i dag end i går?'),
    q('Hvem i dit liv fortjener at høre om dit mål?', 'Hvad skete der, da du sagde det højt?'),
    q('Hvor langt tror du, du kan komme, hvis du ikke stopper?', 'Hvad lærte du om dig selv, da det blev langt?'),
    q('Hvad vælger du at se i stedet for det, der er galt?', 'Hvordan ændrede din dag sig uden klager?'),
    q('Hvem kan du gøre en forskel for i dag?', 'Hvordan føltes det at give uden at få noget igen?'),
    q('Hvad håber du, at du har gjort om et år?', 'Hvilken sætning i dit brev rørte dig mest?'),
    q('Hvad betyder det for dig at gennemføre i morgen?', 'Hvad har du allerede vundet, uanset hvordan finalen går?'),
    q('Hvem er du nu, som du ikke var for 30 dage siden?', 'Hvad vil du tage med dig fra de 30 dage resten af livet?'),
  ],
  en: [
    q('Who do you want to be in 30 days, and what does that person do today?', 'What did you feel when you wrote down your why?'),
    q('Which promise to yourself have you broken most often, and what has it cost you?', 'Who do you become if you keep your word to yourself every day?'),
    q('What do you want to fill your first thoughts with today?', 'What did the first hour give you that your phone usually takes?'),
    q('What do you want to prove to yourself today?', 'When today did you choose to keep going when you could have stopped?'),
    q('What will you let go of tonight to give yourself more tomorrow?', 'What are you proud you prioritised today?'),
    q('What have you put off that you are ready to finish?', 'How does it feel to have more space, outside and inside?'),
    q('What has this week shown you that you can do?', 'What would you tell yourself from day 1 now?'),
    q('How will you look after your body today?', 'How has your body thanked you today?'),
    q('What will you listen for when it is quiet?', 'Which thought came that you had not heard before?'),
    q('Who decides your choices today: you or your habits?', 'When did you say no today, and what did you say yes to instead?'),
    q('What do you do when it gets boring?', 'What did you learn about your persistence today?'),
    q('What will you give yourself today that you deserve?', 'How did it feel to make something good for yourself from scratch?'),
    q('Who can you lift today by bringing them along?', 'What did doing it with someone else give you?'),
    q('What do you want to see change by day 30?', 'What do your numbers show that you are proud of?'),
    q('Where are you stronger than you think?', 'What did you tell yourself during those 60 seconds?'),
    q('What does the day become when the hardest thing is done first?', 'How did the rest of the day feel once the hardest thing was done?'),
    q('What matters most to you right now?', 'What did you make room for by saying no?'),
    q('What do you need to hear from yourself today?', 'What came up in the silence?'),
    q('What do you already have that you forget to see?', 'Who or what made your day better than you expected?'),
    q('What would you do today if you were not afraid?', 'What did the fear show you when you did it anyway?'),
    q('Who are you becoming?', 'What proof do you have from the last 21 days that you are that person?'),
    q('What is the biggest thing you dare to dream of?', 'How did it feel to write your big goal down?'),
    q('What is the first step you can take, however you feel?', 'What makes your goal more possible today than yesterday?'),
    q('Who in your life deserves to hear about your goal?', 'What happened when you said it out loud?'),
    q('How far do you think you can go if you do not stop?', 'What did you learn about yourself when it got long?'),
    q('What do you choose to see instead of what is wrong?', 'How did your day change without complaining?'),
    q('Who can you make a difference for today?', 'How did it feel to give without getting anything back?'),
    q('What do you hope you have done a year from now?', 'Which sentence in your letter moved you most?'),
    q('What does finishing tomorrow mean to you?', 'What have you already won, however the finale goes?'),
    q('Who are you now that you were not 30 days ago?', 'What will you carry with you from these 30 days for the rest of your life?'),
  ],
};

/** Patrick's video per day (same for both languages). A file under /videos/ (hosted with the app) or a Vimeo embed URL. */
const VIDEOS: Record<number, string> = {
  1: '/videos/unbreakable-dag-01.mp4',
};

const flat = (weeks: Week[], lang: Lang) => weeks.flatMap((w) => w.days.map((day) => ({ ...day, week: w.name }))).map((day, i) => ({ ...day, ...QUESTIONS[lang][i], ...(VIDEOS[i + 1] ? { video: VIDEOS[i + 1] } : {}) }));
export const CHALLENGE: Record<Lang, (ChallengeDay & DayQuestions & { week: string })[]> = { da: flat(DA, 'da'), en: flat(EN, 'en') };
