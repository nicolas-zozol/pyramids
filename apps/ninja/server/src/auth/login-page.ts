const PAGE = `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Ninja</title>
<style>
body { font-family: system-ui, sans-serif; display: grid; place-items: center; min-height: 100vh; margin: 0; }
form { display: grid; gap: 0.75rem; width: min(20rem, 90vw); }
input, button { font: inherit; padding: 0.5rem 0.75rem; }
p { margin: 0; min-height: 1.25rem; }
</style>
</head>
<body>
<form id="login">
<label for="password">Mot de passe</label>
<input id="password" name="password" type="password" autocomplete="current-password" autofocus required>
<button type="submit">Se connecter</button>
<p id="message" role="alert"></p>
</form>
<script>
const form = document.getElementById('login');
const message = document.getElementById('message');
const MESSAGES = { 401: 'Mot de passe refusé.', 429: 'Trop de tentatives, réessayez plus tard.' };
form.addEventListener('submit', async (event) => {
  event.preventDefault();
  message.textContent = '';
  try {
    const response = await fetch('/api/login', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ password: document.getElementById('password').value }),
    });
    if (response.ok) {
      if (location.pathname === '/login') {
        location.assign('/');
      } else {
        location.reload();
      }
      return;
    }
    message.textContent = MESSAGES[response.status] ?? 'Connexion impossible.';
  } catch {
    message.textContent = 'Connexion impossible.';
  }
});
</script>
</body>
</html>
`;

/** The self-contained HTML page of the login: inline CSS and script, no asset of the UI. */
export function loginPage(): string {
  return PAGE;
}
