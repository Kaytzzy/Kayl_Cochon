window.HOG_SUPABASE_CONFIG = {
    url: 'https://wxlbbtddkamrjuhqnlqi.supabase.co',
    anonKey: 'sb_publishable_3csT6A_AI0UnanbX0e2JlA_7GMZUprX'
};

window.hogSupabaseClient = null;

const supabaseConfig = window.HOG_SUPABASE_CONFIG;
const supabaseSdk = window.supabase;
if (
    supabaseConfig &&
    supabaseConfig.url &&
    !supabaseConfig.url.includes('YOUR_PROJECT_REF') &&
    supabaseConfig.anonKey &&
    !supabaseConfig.anonKey.includes('YOUR_SUPABASE_') &&
    supabaseSdk &&
    typeof supabaseSdk.createClient === 'function'
) {
    window.hogSupabaseClient = supabaseSdk.createClient(
        supabaseConfig.url,
        supabaseConfig.anonKey
    );
}
