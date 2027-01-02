/** Unbreakable 30: one task a day for 30 days. Patrick can replace the texts and add a video per day (Vimeo). */
import type { Lang } from '../i18n';

export type ChallengeDay = { title: string; task: string; why: string; question: string; video?: string };
/**
 * Two questions a day about inner dialogue and identity. The arc: week 1 hear the voice, week 2 how you treat
 * yourself, week 3 whose voice it is, week 4 act as the new one. Answers are private (the participant and the coach).
 */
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
      d('Telefonfri sidste time', 'Læg telefonen væk den sidste time, før du sover. Gerne i et andet rum. Markér dagen, før du lægger den væk, og skriv aftenens svar i morgen.', 'Når der bliver stille, hører du dig selv. Slut dagen med dine egne tanker, ikke andres.', 'Hvad gjorde du med den time?'),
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
      d('Phone-free last hour', 'Put your phone away for the last hour before you sleep. Preferably in another room. Tick off the day before you put it away, and write tonight’s answer tomorrow.', 'When it gets quiet, you hear yourself. End the day with your own thoughts, not other people’s.', 'What did you do with that hour?'),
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
    q('Hvad er det, du ikke vil høre, når der bliver stille?', 'Hvad dukkede op, da telefonen var væk?'),
    q('Hvad siger stemmen i dit hoved, lige før du giver op?', 'Hvornår i dag havde du lyst til at stoppe, og hvad sagde du til dig selv?'),
    q('Hvem får det bedste af dig, og hvad er der tilbage til dig selv?', 'Føler du, at du skal gøre dig fortjent til hvile? Hvor har du lært det?'),
    q('Hvad undgår du at se på, og hvad siger du til dig selv om det?', 'Hvilken gammel historie om dig selv er du klar til at rydde ud?'),
    q('Hvilken sætning har du sagt oftest til dig selv i denne uge?', 'Ville du sige den sætning til en, du elsker? Hvad vil du sige i stedet?'),
    q('Taler du til din krop som en ven eller som en modstander?', 'Hvad har din krop båret dig igennem, som du aldrig har takket den for?'),
    q('Hvilken tanke prøver du at overdøve?', 'Hvilken tanke kom igen og igen, og hvad prøver den at fortælle dig?'),
    q('Hvad trøster du dig selv med, når noget er svært?', 'Hvad havde du i virkeligheden brug for, da trangen kom?'),
    q('Hvem har fortalt dig, hvad du kan og ikke kan?', 'Hvad sagde stemmen, da du ville springe over, og hvem fik lov at bestemme?'),
    q('Behandler du dig selv som en, der er værd at gøre sig umage for?', 'Hvornår føler du dig god nok, uden at du har præsteret noget?'),
    q('Hvilken side af dig viser du sjældent til andre?', 'Hvem er du, når du er sammen med en, du er tryg ved?'),
    q('Hvad måler du dit eget værd på?', 'Hvem er du, hvis tallet aldrig ændrer sig?'),
    q('Hvad siger du til dig selv, når noget er ubehageligt?', 'Hvilken sætning fik dig igennem de 60 sekunder, og hvor i dit liv har du brug for den?'),
    q('Hvad er du bange for, at det siger om dig, hvis du ikke lykkes?', 'Hvad ved du om dig selv nu, som du ikke vidste i morges?'),
    q('Hvem er du bange for at skuffe, og hvad koster det dig?', 'Hvem er du, når du ikke prøver at gøre alle tilfredse?'),
    q('Hvis stemmen i dit hoved tilhørte nogen, hvem lyder den så som?', 'Hvilken stemme var din egen, og hvilken har du lånt af andre?'),
    q('Hvad er du god til, som du har svært ved at sige højt?', 'Hvilken egenskab hos dig selv er du taknemmelig for?'),
    q('Hvad ville du gøre, hvis du ikke skulle bevise noget for nogen?', 'Hvad troede du om dig selv, før du gjorde det, og hvad tror du nu?'),
    q('Hvem har du været for at passe ind, og hvem er du, når du slipper det?', 'Skriv sætningen færdig: "Jeg er en, der …" Hvilket bevis har du fra de sidste 21 dage?'),
    q('Hvilken drøm har du gjort mindre, så den ikke kunne skuffe dig?', 'Hvem skal du være for at nå det mål, og hvor er du det allerede?'),
    q('Hvad ville den person, du er ved at blive, gøre i morgen tidlig?', 'Hvilken undskyldning kender du bedst, og hvad svarer du den nu?'),
    q('Hvad er du bange for, at andre tænker, når du siger din drøm højt?', 'Hvordan lød din egen stemme, da du sagde det?'),
    q('Hvor går din grænse, og hvem har sat den?', 'Da det blev hårdt: var det den gamle stemme eller den nye, der talte?'),
    q('Hvor i dit liv venter du på, at en anden ændrer sig?', 'Hvad ændrede sig, da du talte anderledes til dig selv?'),
    q('Hvad giver du andre, som du sjældent giver dig selv?', 'Hvordan ville dit liv se ud, hvis du var lige så god ved dig selv?'),
    q('Hvad er du klar til at tilgive dig selv for?', 'Hvilken sætning i dit brev var sværest at skrive?'),
    q('Hvornår holdt du op med at tro på dig selv, og hvornår begyndte du igen?', 'Hvad vil du sige til dig selv i morgen, når det bliver hårdt?'),
    q('Hvem er du, når ingen kigger på?', 'Læs dit Dag 0 igen. Hvad vil du sige til den person, der skrev det?'),
  ],
  en: [
    q('Who do you want to be in 30 days, and what does that person do today?', 'What did you feel when you wrote down your why?'),
    q('Which promise to yourself have you broken most often, and what has it cost you?', 'Who do you become if you keep your word to yourself every day?'),
    q('What is it you don’t want to hear when it gets quiet?', 'What came up when the phone was away?'),
    q('What does the voice in your head say right before you give up?', 'When today did you feel like stopping, and what did you tell yourself?'),
    q('Who gets the best of you, and what is left for yourself?', 'Do you feel you have to earn rest? Where did you learn that?'),
    q('What do you avoid looking at, and what do you tell yourself about it?', 'Which old story about yourself are you ready to clear out?'),
    q('Which sentence have you said to yourself most often this week?', 'Would you say that sentence to someone you love? What will you say instead?'),
    q('Do you talk to your body as a friend or as an opponent?', 'What has your body carried you through that you have never thanked it for?'),
    q('Which thought are you trying to drown out?', 'Which thought came back again and again, and what is it trying to tell you?'),
    q('What do you comfort yourself with when things are hard?', 'What did you really need when the craving came?'),
    q('Who told you what you can and can’t do?', 'What did the voice say when you wanted to skip, and who got to decide?'),
    q('Do you treat yourself as someone worth making an effort for?', 'When do you feel good enough without having achieved anything?'),
    q('Which side of you do you rarely show others?', 'Who are you when you are with someone you feel safe with?'),
    q('What do you measure your own worth by?', 'Who are you if the number never changes?'),
    q('What do you tell yourself when something is uncomfortable?', 'Which sentence got you through the 60 seconds, and where in your life do you need it?'),
    q('What are you afraid it says about you if you don’t succeed?', 'What do you know about yourself now that you didn’t know this morning?'),
    q('Who are you afraid to disappoint, and what does it cost you?', 'Who are you when you are not trying to please everyone?'),
    q('If the voice in your head belonged to someone, who does it sound like?', 'Which voice was your own, and which have you borrowed from others?'),
    q('What are you good at that you find hard to say out loud?', 'Which quality in yourself are you grateful for?'),
    q('What would you do if you had nothing to prove to anyone?', 'What did you believe about yourself before you did it, and what do you believe now?'),
    q('Who have you been in order to fit in, and who are you when you let go of it?', 'Finish the sentence: "I am someone who …" What proof do you have from the last 21 days?'),
    q('Which dream have you made smaller so it couldn’t disappoint you?', 'Who do you need to be to reach that goal, and where are you that person already?'),
    q('What would the person you are becoming do tomorrow morning?', 'Which excuse do you know best, and how do you answer it now?'),
    q('What are you afraid others will think when you say your dream out loud?', 'How did your own voice sound when you said it?'),
    q('Where is your limit, and who set it?', 'When it got hard: was it the old voice or the new one that spoke?'),
    q('Where in your life are you waiting for someone else to change?', 'What changed when you talked to yourself differently?'),
    q('What do you give others that you rarely give yourself?', 'What would your life look like if you were just as kind to yourself?'),
    q('What are you ready to forgive yourself for?', 'Which sentence in your letter was hardest to write?'),
    q('When did you stop believing in yourself, and when did you start again?', 'What will you tell yourself tomorrow when it gets hard?'),
    q('Who are you when nobody is watching?', 'Read your Day 0 again. What would you say to the person who wrote it?'),
  ],
};

/** Patrick's video per day (same for both languages). A file under /videos/ (hosted with the app) or a Vimeo embed URL. */
const VIDEOS: Record<number, string> = {
  1: '/videos/unbreakable-dag-01.mp4',
  2: '/videos/unbreakable-dag-02.mp4',
  3: '/videos/unbreakable-dag-03.mp4',
};

const flat = (weeks: Week[], lang: Lang) => weeks.flatMap((w) => w.days.map((day) => ({ ...day, week: w.name }))).map((day, i) => ({ ...day, ...QUESTIONS[lang][i], ...(VIDEOS[i + 1] ? { video: VIDEOS[i + 1] } : {}) }));
export const CHALLENGE: Record<Lang, (ChallengeDay & DayQuestions & { week: string })[]> = { da: flat(DA, 'da'), en: flat(EN, 'en') };
