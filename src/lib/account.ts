import { t } from '../i18n';
import { callFunction, supabase } from './supabase';

/** Delete the signed-in account and all its data (asks twice). Required in-app by the App Store and Google Play. */
export async function deleteAccount(userId: string) {
  if (!confirm(t('Delete your account and all your data? This cannot be undone.'))) return;
  if (!confirm(t('Are you sure? Your subscription is cancelled immediately.'))) return;
  try {
    await callFunction('delete-account', {});
    try {
      localStorage.removeItem(`ps-daily:${userId}`);
    } catch {
      /* ignore */
    }
    await supabase.auth.signOut();
    alert(t('Your account has been deleted.'));
  } catch (e) {
    alert(e instanceof Error ? t(e.message) : t('Something went wrong — please try again.'));
  }
}
