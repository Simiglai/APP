/**
 * "What happens if…": the effect of sleep, food, exercise and mental habits over time.
 * Research-based tendencies (sources per area), not personal medical advice.
 * Meter values are an illustration of the direction, not measurements.
 */
import type { Lang } from '../i18n';

export type Area = 'sleep' | 'food' | 'move' | 'mind';
export type Path = 'skip' | 'do';
export const STOPS = ['week', 'month', 'year', 'years5'] as const;
export type Stop = (typeof STOPS)[number];

type Text = { title: string; points: string[]; fact?: { big: string; text: string } };
type AreaContent = {
  icon: string;
  label: string;
  skip: string; // the habit when you don't do it
  do: string; // the habit when you do
  stops: Record<Stop, Record<Path, Text>>;
  sources: string[];
};

/** Energy, body, brain, health (0–100). Same direction for every area: an illustration. */
export const METERS: Record<Path, Record<Stop, [number, number, number, number]>> = {
  skip: { week: [72, 90, 70, 96], month: [60, 80, 58, 90], year: [45, 62, 48, 74], years5: [32, 46, 38, 52] },
  do: { week: [86, 92, 86, 97], month: [91, 94, 91, 97], year: [94, 96, 94, 97], years5: [95, 96, 95, 96] },
};

export const STOP_LABEL: Record<Lang, Record<Stop, string>> = {
  da: { week: '1 uge', month: '1 måned', year: '1 år', years5: '5 år' },
  en: { week: '1 week', month: '1 month', year: '1 year', years5: '5 years' },
};
export const METER_LABEL: Record<Lang, string[]> = {
  da: ['Energi', 'Krop', 'Hjerne', 'Helbred'],
  en: ['Energy', 'Body', 'Brain', 'Health'],
};

export const FUTURE: Record<Lang, Record<Area, AreaContent>> = {
  da: {
    sleep: {
      icon: '😴',
      label: 'Søvn',
      skip: 'Under 6 timers søvn hver nat',
      do: '7–9 timers søvn hver nat',
      stops: {
        week: {
          skip: {
            title: 'Du kører på reserven',
            points: ['Koncentration og reaktionsevne falder: 17–19 timer vågen svarer til omkring 0,5 ‰ alkohol i blodet', 'Sulthormonerne skifter, så du får mere lyst til sukker og fedt', 'Kortere lunte og mere svingende humør'],
            fact: { big: '+385 kcal', text: 'spiser man i gennemsnit ekstra om dagen efter for lidt søvn' },
          },
          do: {
            title: 'Skarpere og roligere',
            points: ['Bedre fokus og hurtigere beslutninger', 'Færre trang-anfald og nemmere at spise efter planen', 'Mere overskud til familie, arbejde og træning'],
          },
        },
        month: {
          skip: {
            title: 'Kroppen begynder at betale',
            points: ['Immunforsvaret svækkes, og du bliver oftere syg', 'Kroppen håndterer blodsukker dårligere', 'Træningen giver mindre: dårligere restitution og langsommere fremgang', 'Vægten begynder at snige sig op'],
            fact: { big: '4,2×', text: 'større risiko for at blive forkølet, når man sover under 6 timer' },
          },
          do: {
            title: 'Du restituerer og bliver stærkere',
            points: ['Bedre restitution og mere ud af hver træning', 'Stærkere immunforsvar', 'Nemmere at holde vægten'],
            fact: { big: '+9 %', text: 'bedre skudpræcision hos basketballspillere, der sov ca. 10 timer i 5–7 uger. De blev også hurtigere' },
          },
        },
        year: {
          skip: {
            title: 'Vanen sætter sig i kroppen',
            points: ['Højere risiko for vægtøgning og højt blodtryk', 'Højere risiko for type 2-diabetes', 'Mere uro, nedtrykthed og lavere livskvalitet'],
            fact: { big: '+28 %', text: 'højere risiko for type 2-diabetes ved kort søvn' },
          },
          do: {
            title: 'Stabil energi året rundt',
            points: ['Stabil vægt og bedre blodsukker', 'Mere energi til at træne og prioritere det vigtige', 'Bedre til at håndtere stress og følelser'],
          },
        },
        years5: {
          skip: {
            title: 'Det koster på hjertet og hjernen',
            points: ['Højere risiko for hjertesygdom og blodprop', 'Kort søvn i 50’erne og 60’erne hænger sammen med ca. 30 % højere risiko for demens', 'Flere sygedage og mindre overskud'],
            fact: { big: '+48 %', text: 'højere risiko for at udvikle eller dø af hjertesygdom ved kort søvn' },
          },
          do: {
            title: 'En investering i et langt liv',
            points: ['Lavere risiko for hjertesygdom, diabetes og depression', 'En sundere hjerne, der bedre beskyttes mod demens', 'Mere energi i de år, der betyder mest'],
          },
        },
      },
      sources: [
        'Williamson & Feyer, Occup Environ Med 2000 (søvnmangel vs. alkohol)',
        'Al Khatib m.fl., Eur J Clin Nutr 2017 (+385 kcal)',
        'Prather m.fl., Sleep 2015 (forkølelse 4,2×)',
        'Mah m.fl., Sleep 2011 (basketball)',
        'Cappuccio m.fl., Diabetes Care 2010 (type 2-diabetes)',
        'Cappuccio m.fl., Eur Heart J 2011 (hjertesygdom)',
        'Sabia m.fl., Nature Communications 2021 (demens)',
      ],
    },
    food: {
      icon: '🥗',
      label: 'Kost',
      skip: 'Mest ultraforarbejdet mad, lidt protein og grønt',
      do: 'Rigtig mad med protein og grønt til hvert måltid',
      stops: {
        week: {
          skip: {
            title: 'Op og ned i energi',
            points: ['Blodsukkeret svinger, så du får energidyk og trang', 'Du bliver hurtigere sulten igen', 'Dårligere søvn og koncentration'],
            fact: { big: '+500 kcal', text: 'spiste forsøgspersoner ekstra om dagen på ultraforarbejdet mad, uden at føle sig mere mætte' },
          },
          do: {
            title: 'Stabil energi',
            points: ['Jævn energi gennem dagen', 'Protein holder dig mæt længere', 'Færre trang-anfald om aftenen'],
          },
        },
        month: {
          skip: {
            title: 'Vægten og maven reagerer',
            points: ['Vægten stiger: ca. 0,9 kg på bare 2 uger i forsøg', 'Tarmfloraen ændrer sig til det dårligere', 'For lidt protein giver dårligere restitution og mindre muskel'],
            fact: { big: '+0,9 kg', text: 'på 2 uger med ultraforarbejdet kost i et kontrolleret forsøg' },
          },
          do: {
            title: 'Kroppen begynder at ændre sig',
            points: ['Bedre kropssammensætning sammen med træning', 'Bedre fordøjelse og restitution', 'Du lærer, hvad der giver dig energi'],
          },
        },
        year: {
          skip: {
            title: 'Kiloene og tallene stiger',
            points: ['Flere kilo, især omkring maven', 'Stigende blodtryk og kolesterol', 'Højere risiko for fedtlever'],
          },
          do: {
            title: 'Sundere tal og mere muskel',
            points: ['En sundere vægt, som er nemmere at holde', 'Bedre blodtryk og kolesterol', 'Mere muskel, når du kombinerer med styrketræning'],
          },
        },
        years5: {
          skip: {
            title: 'Risikoen vokser',
            points: ['Højere risiko for type 2-diabetes og hjerte-kar-sygdom', 'Højere risiko for depression', 'Lavere energi og livskvalitet'],
            fact: { big: '+50 %', text: 'højere risiko for at dø af hjerte-kar-sygdom ved et højt indtag af ultraforarbejdet mad' },
          },
          do: {
            title: 'Et stærkt fundament',
            points: ['Lavere risiko for diabetes og hjertesygdom', 'Bedre humør og mental sundhed', 'Mere energi til det, du elsker'],
            fact: { big: '−30 %', text: 'færre hjerte-kar-tilfælde på en middelhavskost i et stort forsøg' },
          },
        },
      },
      sources: [
        'Hall m.fl., Cell Metabolism 2019 (ultraforarbejdet kost: +500 kcal og +0,9 kg)',
        'Lane m.fl., BMJ 2024 (ultraforarbejdet mad og 32 helbredsudfald)',
        'Estruch m.fl., NEJM 2018, PREDIMED (middelhavskost)',
      ],
    },
    move: {
      icon: '🏃',
      label: 'Motion',
      skip: 'Under 3.000 skridt om dagen og ingen træning',
      do: '150+ minutters motion om ugen og styrke 2 gange',
      stops: {
        week: {
          skip: {
            title: 'Stiv og træg',
            points: ['Stivere krop og mindre energi', 'Dårligere søvn', 'Lavere humør'],
          },
          do: {
            title: 'Bedre humør med det samme',
            points: ['Motion løfter humøret samme dag', 'Du sover bedre', 'Mere energi, ikke mindre'],
          },
        },
        month: {
          skip: {
            title: 'Formen forsvinder hurtigt',
            points: ['Konditionen falder mærkbart på få uger', 'Efter 2 uger med få skridt: dårligere blodsukker, mere mavefedt og mindre muskel i benene', 'Hverdagen føles tungere'],
            fact: { big: 'op til −14 %', text: 'kondition på under 4 uger uden træning' },
          },
          do: {
            title: 'Du kan mærke fremgangen',
            points: ['Målbart bedre kondition og styrke', 'Mere overskud i hverdagen', 'Træning bliver en vane, ikke en kamp'],
          },
        },
        year: {
          skip: {
            title: 'Kroppen bliver svagere',
            points: ['Tab af muskel og styrke', 'Vægt og blodtryk stiger', 'Mere ondt i ryg og led'],
          },
          do: {
            title: 'Stærkere end nogensinde',
            points: ['Mere muskel og en sundere vægt', 'Lavere blodtryk og hvilepuls', 'Mindre uro og bedre selvværd'],
          },
        },
        years5: {
          skip: {
            title: 'Den største risiko af dem alle',
            points: ['Højere risiko for hjertesygdom, type 2-diabetes og depression', 'Lav kondition hænger lige så stærkt sammen med tidlig død som rygning', 'Mindre frihed til at gøre det, du har lyst til'],
          },
          do: {
            title: 'Flere gode år',
            points: ['20–30 % lavere risiko for tidlig død', 'Lavere risiko for depression og demens', 'En krop, der kan holde til eventyr'],
            fact: { big: '−20–30 %', text: 'lavere risiko for tidlig død med 150–300 minutters motion om ugen' },
          },
        },
      },
      sources: [
        'Krogh-Madsen m.fl., J Appl Physiol 2010 (2 uger med få skridt)',
        'Mujika & Padilla, Sports Med 2000 (tab af kondition)',
        'Mandsager m.fl., JAMA Netw Open 2018 (kondition og dødelighed)',
        'Lee m.fl., Circulation 2022 (150–300 min. om ugen)',
      ],
    },
    mind: {
      icon: '🧠',
      label: 'Mentalt',
      skip: 'Konstant stress, ingen pauser og telefonen altid tændt',
      do: 'Daglig refleksion, pauser og tid med dem, du holder af',
      stops: {
        week: {
          skip: {
            title: 'Spredt og presset',
            points: ['Dårligere søvn', 'Mere irritabel', 'Svært at fokusere på det vigtige'],
          },
          do: {
            title: 'Klarere og roligere',
            points: ['Klarere prioriteter hver dag', 'Taknemmelighed og refleksion løfter humøret', 'Mere ro i kroppen'],
          },
        },
        month: {
          skip: {
            title: 'Stressen bider sig fast',
            points: ['Stresshormonerne forbliver høje', 'Du bliver oftere syg', 'Mindre motivation og dårligere madvalg'],
          },
          do: {
            title: 'Mere robust',
            points: ['Bedre søvn', 'Du håndterer pres bedre', 'Få ugers mindfulness kan mindske stress og uro'],
          },
        },
        year: {
          skip: {
            title: 'Risiko for at gå ned',
            points: ['Øget risiko for udbrændthed', 'Øget risiko for angst og depression', 'Relationerne lider'],
          },
          do: {
            title: 'Du stoler på dig selv',
            points: ['Stærke vaner og selvtillid', 'Bedre relationer', 'Mere mod til at sætte store mål'],
          },
        },
        years5: {
          skip: {
            title: 'Det rammer også kroppen',
            points: ['Langvarigt arbejdspres hænger sammen med højere risiko for hjertesygdom', 'Ensomhed hænger sammen med højere risiko for tidlig død', 'Mindre glæde ved livet'],
            fact: { big: '+29 %', text: 'højere risiko for tidlig død ved social isolation' },
          },
          do: {
            title: 'Et langt og lykkeligt liv',
            points: ['Gode relationer er en af de stærkeste forudsigelser for et langt og lykkeligt liv', 'Mere mening og glæde', 'Du bliver den, du gerne vil være'],
          },
        },
      },
      sources: [
        'Kivimäki m.fl., Lancet 2012 (arbejdspres og hjertesygdom)',
        'Holt-Lunstad m.fl., Perspect Psychol Sci 2015 (social isolation)',
        'Khoury m.fl., J Psychosom Res 2015 (mindfulness og stress)',
        'Harvard Study of Adult Development (relationer og et langt liv)',
      ],
    },
  },
  en: {
    sleep: {
      icon: '😴',
      label: 'Sleep',
      skip: 'Under 6 hours of sleep every night',
      do: '7–9 hours of sleep every night',
      stops: {
        week: {
          skip: {
            title: 'Running on empty',
            points: ['Focus and reaction time drop: 17–19 hours awake is like a 0.05 % blood alcohol level', 'Hunger hormones shift, so you crave more sugar and fat', 'Shorter fuse and swinging mood'],
            fact: { big: '+385 kcal', text: 'eaten on average per day after too little sleep' },
          },
          do: {
            title: 'Sharper and calmer',
            points: ['Better focus and faster decisions', 'Fewer cravings, easier to eat to plan', 'More energy for family, work and training'],
          },
        },
        month: {
          skip: {
            title: 'Your body starts paying',
            points: ['Your immune system weakens and you get sick more often', 'Your body handles blood sugar worse', 'Training gives less: poorer recovery, slower progress', 'Weight starts creeping up'],
            fact: { big: '4.2×', text: 'higher risk of catching a cold when sleeping under 6 hours' },
          },
          do: {
            title: 'You recover and get stronger',
            points: ['Better recovery and more from every session', 'A stronger immune system', 'Easier to hold your weight'],
            fact: { big: '+9 %', text: 'better shooting accuracy in basketball players who slept about 10 hours for 5–7 weeks. They got faster too' },
          },
        },
        year: {
          skip: {
            title: 'The habit settles in your body',
            points: ['Higher risk of weight gain and high blood pressure', 'Higher risk of type 2 diabetes', 'More anxiety, low mood and lower quality of life'],
            fact: { big: '+28 %', text: 'higher risk of type 2 diabetes with short sleep' },
          },
          do: {
            title: 'Steady energy all year',
            points: ['Stable weight and better blood sugar', 'More energy to train and do what matters', 'Better at handling stress and emotions'],
          },
        },
        years5: {
          skip: {
            title: 'It costs your heart and brain',
            points: ['Higher risk of heart disease and stroke', 'Short sleep in your 50s and 60s is linked to about 30 % higher risk of dementia', 'More sick days and less energy'],
            fact: { big: '+48 %', text: 'higher risk of developing or dying from heart disease with short sleep' },
          },
          do: {
            title: 'An investment in a long life',
            points: ['Lower risk of heart disease, diabetes and depression', 'A healthier brain, better protected against dementia', 'More energy in the years that matter most'],
          },
        },
      },
      sources: [
        'Williamson & Feyer, Occup Environ Med 2000 (sleep loss vs. alcohol)',
        'Al Khatib et al., Eur J Clin Nutr 2017 (+385 kcal)',
        'Prather et al., Sleep 2015 (colds 4.2×)',
        'Mah et al., Sleep 2011 (basketball)',
        'Cappuccio et al., Diabetes Care 2010 (type 2 diabetes)',
        'Cappuccio et al., Eur Heart J 2011 (heart disease)',
        'Sabia et al., Nature Communications 2021 (dementia)',
      ],
    },
    food: {
      icon: '🥗',
      label: 'Food',
      skip: 'Mostly ultra-processed food, little protein and veg',
      do: 'Real food with protein and veg at every meal',
      stops: {
        week: {
          skip: {
            title: 'Energy up and down',
            points: ['Blood sugar swings bring energy dips and cravings', 'You get hungry again faster', 'Poorer sleep and focus'],
            fact: { big: '+500 kcal', text: 'eaten per day on ultra-processed food in a trial, without feeling fuller' },
          },
          do: {
            title: 'Steady energy',
            points: ['Even energy through the day', 'Protein keeps you full for longer', 'Fewer evening cravings'],
          },
        },
        month: {
          skip: {
            title: 'Your weight and gut react',
            points: ['Weight goes up: about 0.9 kg in just 2 weeks in a trial', 'Your gut bacteria change for the worse', 'Too little protein means poorer recovery and less muscle'],
            fact: { big: '+0.9 kg', text: 'in 2 weeks on an ultra-processed diet in a controlled trial' },
          },
          do: {
            title: 'Your body starts to change',
            points: ['Better body composition together with training', 'Better digestion and recovery', 'You learn what gives you energy'],
          },
        },
        year: {
          skip: {
            title: 'The kilos and the numbers rise',
            points: ['More kilos, especially around the belly', 'Rising blood pressure and cholesterol', 'Higher risk of fatty liver'],
          },
          do: {
            title: 'Healthier numbers and more muscle',
            points: ['A healthier weight that is easier to hold', 'Better blood pressure and cholesterol', 'More muscle when combined with strength training'],
          },
        },
        years5: {
          skip: {
            title: 'The risk grows',
            points: ['Higher risk of type 2 diabetes and heart disease', 'Higher risk of depression', 'Lower energy and quality of life'],
            fact: { big: '+50 %', text: 'higher risk of dying from heart disease with a high intake of ultra-processed food' },
          },
          do: {
            title: 'A strong foundation',
            points: ['Lower risk of diabetes and heart disease', 'Better mood and mental health', 'More energy for what you love'],
            fact: { big: '−30 %', text: 'fewer cardiovascular events on a Mediterranean diet in a large trial' },
          },
        },
      },
      sources: [
        'Hall et al., Cell Metabolism 2019 (ultra-processed diet: +500 kcal and +0.9 kg)',
        'Lane et al., BMJ 2024 (ultra-processed food and 32 health outcomes)',
        'Estruch et al., NEJM 2018, PREDIMED (Mediterranean diet)',
      ],
    },
    move: {
      icon: '🏃',
      label: 'Exercise',
      skip: 'Under 3,000 steps a day and no training',
      do: '150+ minutes of exercise a week and strength twice',
      stops: {
        week: {
          skip: {
            title: 'Stiff and sluggish',
            points: ['A stiffer body and less energy', 'Poorer sleep', 'Lower mood'],
          },
          do: {
            title: 'Better mood right away',
            points: ['Exercise lifts your mood the same day', 'You sleep better', 'More energy, not less'],
          },
        },
        month: {
          skip: {
            title: 'Your fitness disappears fast',
            points: ['Fitness drops noticeably within weeks', 'After 2 weeks of few steps: worse blood sugar, more belly fat and less leg muscle', 'Everyday life feels heavier'],
            fact: { big: 'up to −14 %', text: 'fitness in under 4 weeks without training' },
          },
          do: {
            title: 'You can feel the progress',
            points: ['Measurably better fitness and strength', 'More energy in everyday life', 'Training becomes a habit, not a fight'],
          },
        },
        year: {
          skip: {
            title: 'Your body gets weaker',
            points: ['Loss of muscle and strength', 'Weight and blood pressure rise', 'More back and joint pain'],
          },
          do: {
            title: 'Stronger than ever',
            points: ['More muscle and a healthier weight', 'Lower blood pressure and resting heart rate', 'Less anxiety and more self-esteem'],
          },
        },
        years5: {
          skip: {
            title: 'The biggest risk of them all',
            points: ['Higher risk of heart disease, type 2 diabetes and depression', 'Low fitness is as strongly linked to early death as smoking', 'Less freedom to do what you want'],
          },
          do: {
            title: 'More good years',
            points: ['20–30 % lower risk of early death', 'Lower risk of depression and dementia', 'A body ready for adventures'],
            fact: { big: '−20–30 %', text: 'lower risk of early death with 150–300 minutes of exercise a week' },
          },
        },
      },
      sources: [
        'Krogh-Madsen et al., J Appl Physiol 2010 (2 weeks of few steps)',
        'Mujika & Padilla, Sports Med 2000 (loss of fitness)',
        'Mandsager et al., JAMA Netw Open 2018 (fitness and mortality)',
        'Lee et al., Circulation 2022 (150–300 min a week)',
      ],
    },
    mind: {
      icon: '🧠',
      label: 'Mind',
      skip: 'Constant stress, no breaks and your phone always on',
      do: 'Daily reflection, breaks and time with people you love',
      stops: {
        week: {
          skip: {
            title: 'Scattered and pressured',
            points: ['Poorer sleep', 'More irritable', 'Hard to focus on what matters'],
          },
          do: {
            title: 'Clearer and calmer',
            points: ['Clearer priorities every day', 'Gratitude and reflection lift your mood', 'More calm in your body'],
          },
        },
        month: {
          skip: {
            title: 'Stress takes hold',
            points: ['Stress hormones stay high', 'You get sick more often', 'Less motivation and poorer food choices'],
          },
          do: {
            title: 'More resilient',
            points: ['Better sleep', 'You handle pressure better', 'A few weeks of mindfulness can reduce stress and anxiety'],
          },
        },
        year: {
          skip: {
            title: 'Risk of breaking down',
            points: ['Higher risk of burnout', 'Higher risk of anxiety and depression', 'Your relationships suffer'],
          },
          do: {
            title: 'You trust yourself',
            points: ['Strong habits and self-belief', 'Better relationships', 'More courage to set big goals'],
          },
        },
        years5: {
          skip: {
            title: 'It hits your body too',
            points: ['Long-term work strain is linked to higher risk of heart disease', 'Loneliness is linked to higher risk of early death', 'Less joy in life'],
            fact: { big: '+29 %', text: 'higher risk of early death with social isolation' },
          },
          do: {
            title: 'A long and happy life',
            points: ['Good relationships are one of the strongest predictors of a long, happy life', 'More meaning and joy', 'You become who you want to be'],
          },
        },
      },
      sources: [
        'Kivimäki et al., Lancet 2012 (work strain and heart disease)',
        'Holt-Lunstad et al., Perspect Psychol Sci 2015 (social isolation)',
        'Khoury et al., J Psychosom Res 2015 (mindfulness and stress)',
        'Harvard Study of Adult Development (relationships and a long life)',
      ],
    },
  },
};
