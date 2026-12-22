/* logo.js: when Maquette is installed from Claude as a desktop app, this hands over its logo.
   Without it the app gets a stock symbol. Everywhere else it does nothing. */
{
  const logo = async () => {
    const desktop = await self.claude?.use?.('desktop'); if (!desktop?.app?.dock) return;
    // A Mac expects a margin around an icon. Windows expects none.
    const windows = await Promise.resolve(desktop.os?.platform?.()).catch(() => '') === 'win32', r = await fetch(windows ? 'icons/icon-512.png' : 'icons/app-icon.png'); if (!r.ok) throw new Error('icon ' + r.status);
    const png = new Blob([await r.arrayBuffer()], { type: 'image/png' }), url = await new Promise((ok, no) => { const f = new FileReader(); f.onload = () => ok(f.result); f.onerror = no; f.readAsDataURL(png); });
    await desktop.app.dock.setIcon(url);
  };
  logo().catch(e => console.error('The logo could not be set.', e));
}
