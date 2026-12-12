// Demo is the safe default. Shared database editing requires explicitly setting IS_DEMO=false.
// Background ingestion still maintains the forecast database independently of visitor interactions.
export const demoEnabled = (setting: string | undefined) => setting !== 'false';
export const isDemo = () => demoEnabled(process.env.IS_DEMO);
export const DEMO_MESSAGE = 'This is a demo: your changes are kept only in this browser tab, not in the database.';
