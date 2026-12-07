// Traduce gli errori (Supabase, rete, altro) in frasi comprensibili in italiano.
const PER_CODICE: Record<string, string> = {
  invalid_credentials: 'Email o password sbagliate.',
  email_not_confirmed: "L'email non è ancora confermata.",
  user_not_found: 'Nessun account con questa email.',
  otp_expired: 'Il codice è sbagliato o scaduto. Chiedine uno nuovo.',
  over_email_send_rate_limit: "Troppe email inviate. Riprova tra un'ora.",
  over_request_rate_limit: 'Troppi tentativi. Aspetta qualche minuto e riprova.',
  weak_password: 'Password troppo debole: usa almeno 8 caratteri.',
  same_password: 'La nuova password deve essere diversa da quella attuale.',
  signup_disabled: 'Le nuove iscrizioni sono disattivate.',
};

export function messaggioErrore(errore: unknown): string {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return 'Sei offline. Controlla la connessione e riprova.';
  }
  if (errore && typeof errore === 'object') {
    const codice = 'code' in errore ? errore.code : undefined;
    if (typeof codice === 'string' && codice in PER_CODICE) return PER_CODICE[codice] as string;
    const nome = 'name' in errore ? errore.name : undefined;
    if (nome === 'AuthRetryableFetchError' || nome === 'TypeError') {
      return 'Connessione non riuscita. Controlla la rete e riprova.';
    }
  }
  return 'Qualcosa è andato storto. Riprova tra poco.';
}
