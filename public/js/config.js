// Plan2Photo™ site config.
// Try-free buttons open the live app's no-account preview. /try returns 303,
// sets the guest session, then the app itself returns HTTP 200.
// Sign-in links use /signin, which returns HTTP 200. The bare host only
// redirects there, so it is not used as a call-to-action.
window.P2P_TRY_URL = "https://plan2photo-app-production.up.railway.app/try";
window.P2P_SIGNIN_URL = "https://plan2photo-app-production.up.railway.app/signin";
