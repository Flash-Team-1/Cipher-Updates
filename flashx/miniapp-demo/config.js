// Flash X demo mini app configuration.
// verifyUrl points at the deployed miniapp-demo Edge Function on the
// Flash X Supabase project (initData verification + test payment).
// No secrets belong in this file.
window.FLASHX_DEMO_CONFIG = {
  botUsername: "flashxexamplebot",
  verifyUrl: "https://iupoiaczrjmuuiqawziy.supabase.co/functions/v1/miniapp-demo",
  // Test amounts only. The server records a test receipt and never debits
  // a real Stars/GRAM balance (see REPORT.md, payment contract).
  testStars: 1,
  testGramNano: 10000000 // 0.01 GRAM
};
