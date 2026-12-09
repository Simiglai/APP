/**
 * Glue for the App Store / Google Play builds (Capacitor). On the web every export is a no-op.
 *
 * Store rules: the native apps do not sell memberships (no prices, no checkout, no links to buy).
 * Members buy on the web or directly with Patrick; the apps are for using what they already have.
 */
import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { Browser } from '@capacitor/browser';
import { StatusBar, Style } from '@capacitor/status-bar';
import { SplashScreen } from '@capacitor/splash-screen';
import { useEffect, useRef } from 'react';
import { COMPANY } from '../config';

export const IS_NATIVE = Capacitor.isNativePlatform();
/** Custom URL scheme the native apps answer to (Strava sends the user back with it). */
export const APP_SCHEME = 'com.patricksimiglai.app';
/** Memberships can be bought in this build (web only). */
export const CAN_BUY = !IS_NATIVE;
/** Public address of the web app, for links that must work outside the native shell (emails, legal pages). */
export const WEB_URL = IS_NATIVE ? COMPANY.web : location.origin;

/** Open a page outside the app: system browser sheet in the native apps, new tab on the web. */
export function openExternal(url: string) {
  const abs = new URL(url, IS_NATIVE ? COMPANY.web : location.href).toString();
  if (IS_NATIVE) Browser.open({ url: abs, presentationStyle: 'popover' }).catch(() => window.open(abs, '_blank'));
  else window.open(abs, '_blank', 'noopener');
}

/** One-time setup when the native app starts. */
export function initNative() {
  if (!IS_NATIVE) return;
  document.documentElement.classList.add('is-native');
  StatusBar.setStyle({ style: Style.Default }).catch(() => undefined);
  SplashScreen.hide().catch(() => undefined);

  // The app navigates with buttons; every link (other sites, legal pages) opens in the in-app browser,
  // so the app itself never navigates away from its single page.
  document.addEventListener(
    'click',
    (e) => {
      const a = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
      if (!a) return;
      const href = a.getAttribute('href') ?? '';
      if (/^(mailto|tel|sms):/i.test(href) || href.startsWith('#')) return;
      e.preventDefault();
      openExternal(href);
    },
    true,
  );

  // com.patricksimiglai.app://strava?strava=connected → close the browser sheet and reload with the result
  CapApp.addListener('appUrlOpen', ({ url }) => {
    if (!url.startsWith(`${APP_SCHEME}://`)) return;
    Browser.close().catch(() => undefined);
    const query = url.includes('?') ? url.slice(url.indexOf('?')) : '';
    location.replace(`${location.origin}/${query}`);
  }).catch(() => undefined);
}

/** Android hardware back button: run `handler`; when it returns false the app goes to the background. */
export function useBackButton(handler: () => boolean) {
  const ref = useRef(handler);
  ref.current = handler;
  useEffect(() => {
    if (!IS_NATIVE) return;
    const sub = CapApp.addListener('backButton', () => {
      if (!ref.current()) CapApp.minimizeApp();
    }).catch(() => null);
    return () => {
      sub.then((s) => s?.remove());
    };
  }, []);
}
