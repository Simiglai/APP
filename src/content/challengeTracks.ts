/** Unbreakable 30, the personal track: what you want to work on, with one challenge a week (4 weeks). */
import type { Lang } from '../i18n';

export type Focus = 'voice' | 'courage' | 'calm' | 'body' | 'habits' | 'relations';
export const FOCUSES: Focus[] = ['voice', 'courage', 'calm', 'body', 'habits', 'relations'];
type Track = { icon: string; name: string; about: string; weeks: [string, string, string, string] };

/** Week 1 = days 1-7, 2 = 8-14, 3 = 15-21, 4 = 22-30. */
export const challengeWeek = (day: number) => Math.min(4, Math.max(1, Math.ceil(day / 7)));

export const TRACKS: Record<Lang, Record<Focus, Track>> = {
  da: {
    voice: { icon: '🗣️', name: 'Min indre dialog', about: 'Du er hård ved dig selv og vil tale anderledes til dig selv.', weeks: [
      'Fang stemmen. Skriv én sætning ned hver dag, som du siger til dig selv, når noget går skævt.',
      'Vælg den sætning, der kommer oftest. Skriv, hvad du ville sige til en ven i stedet, og sig det til dig selv hver gang.',
      'Sig din nye sætning højt hver morgen foran spejlet, også når det føles mærkeligt.',
      'Gør én ting, som den gamle stemme altid har sagt, at du ikke kan.'] },
    courage: { icon: '🦁', name: 'Mod', about: 'Du holder dig tilbage og vil turde mere.', weeks: [
      'Skriv 3 ting ned, du har undgået, fordi du var nervøs. Gør den mindste af dem i denne uge.',
      'Sig din ærlige mening én gang i en situation, hvor du plejer at tie.',
      'Spørg om noget, du gerne vil have, selvom svaret kan være nej.',
      'Gør den største af de 3 ting fra uge 1. Sæt dag og tid på nu.'] },
    calm: { icon: '🌙', name: 'Ro og søvn', about: 'Dit hoved kører, og du vil finde ro.', weeks: [
      'Sluk skærmen 30 minutter før sengetid, mindst 5 aftener i denne uge.',
      'Skriv dine tanker ned på papir før sengetid. Det, der står på papiret, behøver du ikke bære på i nat.',
      'Hold 5 minutters pause midt på dagen uden telefon. Træk vejret langsomt, og læg mærke til, hvad du har brug for.',
      'Hold én hel aften fri for pligter og skærm. Læg mærke til, hvad du siger til dig selv, når du ikke laver noget.'] },
    body: { icon: '💪', name: 'Krop og energi', about: 'Du vil have mere energi og være på hold med din krop.', weeks: [
      'Bevæg dig på samme tid hver dag, i et tempo, der passer til dig. 10 minutter tæller.',
      'Skriv hver dag én ting ned, din krop gjorde for dig.',
      'Vælg én øvelse eller tur, og gør den en lille smule længere end sidste uge.',
      'Gør noget med din krop, som du har sagt, du ikke er typen til.'] },
    habits: { icon: '🎯', name: 'Vaner og disciplin', about: 'Du starter godt, men holder ikke fast.', weeks: [
      'Vælg én vane, der tager 2 minutter. Gør den lige efter noget, du allerede gør hver dag.',
      'Regel for ugen: spring aldrig over to dage i træk. Glipper én dag, så gør den lille udgave dagen efter.',
      'Fjern det, der står i vejen: én app, én vane eller én ting i dit hjem.',
      'Gør din vane lidt større, og skriv, hvad den siger om den, du er ved at blive.'] },
    relations: { icon: '❤️', name: 'Mine relationer', about: 'Du vil være mere til stede for dem, du holder af, og for dig selv.', weeks: [
      'Giv én person 15 minutter hver dag med din fulde opmærksomhed og uden telefon.',
      'Sig noget til en, du holder af, som du plejer kun at tænke.',
      'Sæt én grænse, venligt og tydeligt, et sted hvor du plejer at give for meget.',
      'Tag den samtale, du har udskudt, med en, du er tryg ved.'] },
  },
  en: {
    voice: { icon: '🗣️', name: 'My inner dialogue', about: 'You are hard on yourself and want to talk to yourself differently.', weeks: [
      'Catch the voice. Each day, write down one sentence you tell yourself when something goes wrong.',
      'Pick the sentence that comes most often. Write what you would tell a friend instead, and say it to yourself every time.',
      'Say your new sentence out loud in the mirror every morning, even when it feels strange.',
      'Do one thing the old voice has always said you can’t do.'] },
    courage: { icon: '🦁', name: 'Courage', about: 'You hold back and want to dare more.', weeks: [
      'Write down 3 things you have avoided because you were nervous. Do the smallest one this week.',
      'Give your honest opinion once in a situation where you usually stay quiet.',
      'Ask for something you want, even though the answer may be no.',
      'Do the biggest of the 3 things from week 1. Set the day and time now.'] },
    calm: { icon: '🌙', name: 'Calm and sleep', about: 'Your head is racing and you want to find calm.', weeks: [
      'Turn off screens 30 minutes before bed, at least 5 evenings this week.',
      'Write your thoughts on paper before bed. What is on the paper, you don’t have to carry tonight.',
      'Take 5 minutes in the middle of the day without your phone. Breathe slowly and notice what you need.',
      'Keep one whole evening free of duties and screens. Notice what you tell yourself when you are not doing anything.'] },
    body: { icon: '💪', name: 'Body and energy', about: 'You want more energy and to be on the same team as your body.', weeks: [
      'Move at the same time every day, at a pace that suits you. 10 minutes count.',
      'Each day, write down one thing your body did for you.',
      'Pick one exercise or route and do it a little longer than last week.',
      'Do something with your body that you have said you are not the type for.'] },
    habits: { icon: '🎯', name: 'Habits and discipline', about: 'You start well but don’t stick with it.', weeks: [
      'Pick one habit that takes 2 minutes. Do it right after something you already do every day.',
      'This week’s rule: never skip two days in a row. If you miss one, do the small version the day after.',
      'Remove what stands in the way: one app, one habit or one thing in your home.',
      'Make your habit a little bigger, and write what it says about who you are becoming.'] },
    relations: { icon: '❤️', name: 'My relationships', about: 'You want to be more present for the people you love, and for yourself.', weeks: [
      'Give one person 15 minutes of your full attention every day, without your phone.',
      'Tell someone you care about something you usually only think.',
      'Set one boundary, kindly and clearly, where you usually give too much.',
      'Have the conversation you have put off, with someone you feel safe with.'] },
  },
};
