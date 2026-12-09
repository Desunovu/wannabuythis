import { useContext } from 'react';
import { PreferencesContext } from './preferences-context';

export function usePreferences() {
  const value = useContext(PreferencesContext);
  if (!value) throw new Error('PreferencesProvider missing');
  return value;
}
